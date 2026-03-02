import { Controller, Post, Get, Body, Param, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBody } from '@nestjs/swagger';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { ApplyPromocodeDto } from './dto/apply-promocode.dto';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth-guard';
import { CurrentUser } from 'src/common/decorators/current-user-decorator';

@ApiTags('orders')
@UseGuards(JwtAuthGuard)
@Controller('orders')
export class OrdersController {
  constructor(private ordersService: OrdersService) {}

  @Post()
  @ApiOperation({ summary: 'Создать новый заказ' })
  @ApiBody({ type: CreateOrderDto })
  @ApiResponse({ status: 201, description: 'Заказ создан и синхронизирован с ClickHouse' })
  @ApiResponse({ status: 401, description: 'Не авторизован' })
  create(@Body() dto: CreateOrderDto, @CurrentUser() user: { sub: string }) {
    return this.ordersService.create(user.sub, dto);
  }

  @Get('my')
  @ApiOperation({ summary: 'Получить заказы текущего пользователя' })
  @ApiResponse({ status: 200, description: 'Список заказов пользователя с данными о промокоде' })
  getMyOrders(@CurrentUser() user: { sub: string }) {
    return this.ordersService.findMyOrders(user.sub);
  }

  @Post(':id/apply-promocode')
  @Throttle({ strict: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'Применить промокод к существующему заказу' })
  @ApiParam({ name: 'id', description: 'ID заказа' })
  @ApiBody({ type: ApplyPromocodeDto })
  @ApiResponse({ status: 201, description: 'Промокод применён, скидка рассчитана' })
  @ApiResponse({ status: 400, description: 'Промокод недействителен, истёк, превышен лимит или уже применён' })
  @ApiResponse({ status: 403, description: 'Заказ не принадлежит текущему пользователю' })
  @ApiResponse({ status: 404, description: 'Заказ или промокод не найден' })
  applyPromocode(
    @Param('id') orderId: string,
    @Body() dto: ApplyPromocodeDto,
    @CurrentUser() user: { sub: string },
  ) {
    return this.ordersService.applyPromocode(orderId, user.sub, dto);
  }
}
