import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Promocode, PromocodeDocument } from './schemas/promocode.schema';
import { CreatePromocodeDto } from './dto/create-promocode.dto';
import { UpdatePromocodeDto } from './dto/update-promocode.dto';
import { ClickhouseService } from '../clickhouse/clickhouse.service';
import { RedisService } from '../redis/redis.service';
import { toClickhouseDate } from 'src/common/decorators/normalize-date-decorator';



@Injectable()
export class PromocodesService {
  constructor(
    @InjectModel(Promocode.name)
    private promocodeModel: Model<PromocodeDocument>,
    private clickhouseService: ClickhouseService,
    private redisService: RedisService,
  ) {}

  async create(dto: CreatePromocodeDto) {
    const existing = await this.promocodeModel.findOne({
      code: dto.code.toUpperCase(),
    });
    if (existing) {
      throw new ConflictException('Промокод с таким кодом уже существует');
    }

    const promocode = await this.promocodeModel.create({
      ...dto,
      code: dto.code.toUpperCase(),
    });

    await this.syncToClickhouse(promocode);
    await this.redisService.delByPattern('analytics:promocodes:*');

    return promocode;
  }

  async findById(id: string) {
    const promocode = await this.promocodeModel.findById(id);
    if (!promocode) throw new NotFoundException('Промокод не найден');
    return promocode;
  }

  async findByCode(code: string) {
    const promocode = await this.promocodeModel.findOne({
      code: code.toUpperCase(),
    });
    if (!promocode) throw new NotFoundException('Промокод не найден');
    return promocode;
  }

  async update(id: string, dto: UpdatePromocodeDto) {
    const promocode = await this.promocodeModel.findByIdAndUpdate(
      id,
      { ...dto, updatedAt: new Date() },
      { new: true },
    );
    if (!promocode) throw new NotFoundException('Промокод не найден');

    await this.syncToClickhouse(promocode);
    await this.redisService.delByPattern('analytics:promocodes:*');

    return promocode;
  }

  async deactivate(id: string) {
    const promocode = await this.promocodeModel.findByIdAndUpdate(
      id,
      { isActive: false, updatedAt: new Date() },
      { new: true },
    );
    if (!promocode) throw new NotFoundException('Промокод не найден');

    await this.syncToClickhouse(promocode);
    await this.redisService.delByPattern('analytics:promocodes:*');

    return promocode;
  }

  private async syncToClickhouse(promocode: PromocodeDocument) {
    try {
      await this.clickhouseService.insert('promocodes', [
        {
          id: promocode.id,
          code: promocode.code,
          discountPercent: promocode.discountPercent,
          usageLimit: promocode.usageLimit ?? null,
          perUserLimit: promocode.perUserLimit ?? null,
          dateFrom: toClickhouseDate(promocode.dateFrom),
          dateTo: toClickhouseDate(promocode.dateTo),
          isActive: promocode.isActive ? 1 : 0,
          createdAt: toClickhouseDate(promocode.createdAt),
          updatedAt: toClickhouseDate(promocode.updatedAt),
        },
      ]);
    } catch (err) {
      console.error('Failed to sync promocode to ClickHouse', err);
    }
  }
}
