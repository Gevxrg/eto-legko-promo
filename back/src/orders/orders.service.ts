import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Order, OrderDocument } from './schemas/order.schema';
import { CreateOrderDto } from './dto/create-order.dto';
import { ApplyPromocodeDto } from './dto/apply-promocode.dto';
import { PromocodesService } from '../promocodes/promocodes.service';
import { UsersService } from '../users/users.service';
import { ClickhouseService } from '../clickhouse/clickhouse.service';
import { RedisService } from '../redis/redis.service';
import { PromoUsage, PromoUsageDocument } from './schemas/promo-usage.shema';
import { toClickhouseDate } from 'src/common/decorators/normalize-date-decorator';

@Injectable()
export class OrdersService {
  constructor(
    @InjectModel(Order.name) private orderModel: Model<OrderDocument>,
    @InjectModel(PromoUsage.name)
    private promoUsageModel: Model<PromoUsageDocument>,
    private promocodesService: PromocodesService,
    private usersService: UsersService,
    private clickhouseService: ClickhouseService,
    private redisService: RedisService,
  ) {}

  async create(userId: string, dto: CreateOrderDto) {
    const user = await this.usersService.findById(userId);

    const order = await this.orderModel.create({
      userId,
      amount: dto.amount,
    });

    await this.syncOrderToClickhouse(order, user.email, user.name);
    await this.redisService.delByPattern('analytics:orders:*');

    return order;
  }

  async findMyOrders(userId: string) {
    return this.orderModel
      .find({ userId })
      .sort({ createdAt: -1 })
      .populate('promocodeId', 'code discountPercent');
  }

  async applyPromocode(
    orderId: string,
    userId: string,
    dto: ApplyPromocodeDto,
  ) {
    const order = await this.orderModel.findById(orderId);
    if (!order) throw new NotFoundException('Заказ не найден');

    if (order.userId.toString() !== userId) {
      throw new ForbiddenException('Это не ваш заказ');
    }

    if (order.promocodeId) {
      throw new BadRequestException('К этому заказу уже применён промокод');
    }

    const promocode = await this.promocodesService.findByCode(dto.code);

    const lockKey = `promocode:${promocode.id}`;
    const lockToken = await this.redisService.acquireLock(lockKey, 10);

    if (!lockToken) {
      throw new BadRequestException(
        'Промокод сейчас используется, попробуйте через секунду',
      );
    }

    try {
      await this.validatePromocode(promocode, userId);

      const discountAmount = (order.amount * promocode.discountPercent) / 100;

      const updatedOrder = await this.orderModel.findByIdAndUpdate(
        orderId,
        {
          promocodeId: promocode.id,
          discountAmount,
        },
        { new: true },
      );

      const user = await this.usersService.findById(userId);

      const usage = await this.promoUsageModel.create({
        promocodeId: promocode.id,
        userId,
        orderId,
        discountAmount,
      });

      await this.syncOrderToClickhouse(
        updatedOrder!,
        user.email,
        user.name,
        promocode.code,
      );

      await this.syncUsageToClickhouse(
        usage,
        promocode.code,
        user.email,
        user.name,
      );

      await this.redisService.delByPattern('analytics:*');

      return {
        order: updatedOrder,
        discountAmount,
        finalAmount: order.amount - discountAmount,
      };
    } finally {
      await this.redisService.releaseLock(lockKey, lockToken);
    }
  }

  private async validatePromocode(
    promocode: Awaited<ReturnType<PromocodesService['findById']>>,
    userId: string,
  ) {
    if (!promocode.isActive) {
      throw new BadRequestException('Промокод неактивен');
    }

    const now = new Date();

    if (promocode.dateFrom && new Date(promocode.dateFrom) > now) {
      throw new BadRequestException('Промокод ещё не действует');
    }

    if (promocode.dateTo && new Date(promocode.dateTo) < now) {
      throw new BadRequestException('Срок действия промокода истёк');
    }

    if (promocode.usageLimit !== null) {
      const totalUsages = await this.promoUsageModel.countDocuments({
        promocodeId: promocode.id,
      });
      if (totalUsages >= promocode.usageLimit) {
        throw new BadRequestException('Промокод исчерпал лимит использований');
      }
    }

    if (promocode.perUserLimit !== null) {
      const userUsages = await this.promoUsageModel.countDocuments({
        promocodeId: promocode.id,
        userId,
      });
      if (userUsages >= promocode.perUserLimit) {
        throw new BadRequestException(
          'Вы уже использовали этот промокод максимальное количество раз',
        );
      }
    }
  }

  private async syncOrderToClickhouse(
    order: OrderDocument,
    userEmail: string,
    userName: string,
    promocodeCode = '',
  ) {
    try {
      await this.clickhouseService.insert('orders', [
        {
          id: order.id,
          userId: order.userId.toString(),
          userEmail,
          userName,
          amount: order.amount,
          discountAmount: order.discountAmount ?? 0,
          promocodeId: order.promocodeId?.toString() ?? '',
          promocodeCode,
          createdAt: toClickhouseDate(order.createdAt),
          updatedAt: toClickhouseDate(order.updatedAt),
        },
      ]);
    } catch (err) {
      console.error('Failed to sync order to ClickHouse', err);
    }
  }

  private async syncUsageToClickhouse(
    usage: PromoUsageDocument,
    promocodeCode: string,
    userEmail: string,
    userName: string,
  ) {
    try {
      await this.clickhouseService.insert('promo_usages', [
        {
          id: usage.id,
          promocodeId: usage.promocodeId.toString(),
          promocodeCode,
          userId: usage.userId.toString(),
          userEmail,
          userName,
          orderId: usage.orderId.toString(),
          discountAmount: usage.discountAmount,
          usedAt: toClickhouseDate(usage.createdAt),
        },
      ]);
    } catch (err) {
      console.error('Failed to sync usage to ClickHouse', err);
    }
  }
}
