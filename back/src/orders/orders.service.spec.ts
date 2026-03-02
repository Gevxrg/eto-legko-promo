import { Test } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { OrdersService } from './orders.service';
import { Order } from './schemas/order.schema';
import { PromoUsage } from './schemas/promo-usage.shema';
import { PromocodesService } from '../promocodes/promocodes.service';
import { UsersService } from '../users/users.service';
import { ClickhouseService } from '../clickhouse/clickhouse.service';
import { RedisService } from '../redis/redis.service';


function makeOrder(overrides: Record<string, unknown> = {}) {
  return {
    id: 'order-1',
    userId: { toString: () => 'user-1' },
    amount: 1000,
    discountAmount: 0,
    promocodeId: null,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    ...overrides,
  };
}

function makePromo(overrides: Record<string, unknown> = {}) {
  return {
    id: 'promo-1',
    code: 'SAVE20',
    discountPercent: 20,
    isActive: true,
    dateFrom: null,
    dateTo: null,
    usageLimit: null,
    perUserLimit: null,
    ...overrides,
  };
}


const orderModel = {
  findById: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  create: jest.fn(),
  find: jest.fn(),
};

const promoUsageModel = {
  countDocuments: jest.fn(),
  create: jest.fn(),
};

const promocodesService = { findByCode: jest.fn() };
const usersService = { findById: jest.fn() };
const clickhouseService = { insert: jest.fn() };
const redisService = {
  acquireLock: jest.fn(),
  releaseLock: jest.fn(),
  delByPattern: jest.fn(),
};


describe('OrdersService.applyPromocode', () => {
  let service: OrdersService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        OrdersService,
        { provide: getModelToken(Order.name), useValue: orderModel },
        { provide: getModelToken(PromoUsage.name), useValue: promoUsageModel },
        { provide: PromocodesService, useValue: promocodesService },
        { provide: UsersService, useValue: usersService },
        { provide: ClickhouseService, useValue: clickhouseService },
        { provide: RedisService, useValue: redisService },
      ],
    }).compile();

    service = module.get(OrdersService);

    jest.clearAllMocks();

    redisService.acquireLock.mockResolvedValue('lock-token');
    redisService.releaseLock.mockResolvedValue(undefined);
    redisService.delByPattern.mockResolvedValue(undefined);
    clickhouseService.insert.mockResolvedValue(undefined);
    promoUsageModel.countDocuments.mockResolvedValue(0);
    usersService.findById.mockResolvedValue({
      id: 'user-1',
      email: 'user@test.com',
      name: 'Test User',
    });
    promoUsageModel.create.mockResolvedValue({
      id: 'usage-1',
      promocodeId: 'promo-1',
      userId: 'user-1',
      orderId: 'order-1',
      discountAmount: 200,
      createdAt: new Date(),
    });
    orderModel.findByIdAndUpdate.mockResolvedValue({
      ...makeOrder(),
      promocodeId: 'promo-1',
      discountAmount: 200,
    });
  });


  it('throws NotFoundException when order does not exist', async () => {
    orderModel.findById.mockResolvedValue(null);

    await expect(
      service.applyPromocode('order-1', 'user-1', { code: 'SAVE20' }),
    ).rejects.toThrow(NotFoundException);
  });

  it('throws ForbiddenException when order belongs to a different user', async () => {
    orderModel.findById.mockResolvedValue(
      makeOrder({ userId: { toString: () => 'other-user' } }),
    );

    await expect(
      service.applyPromocode('order-1', 'user-1', { code: 'SAVE20' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('throws BadRequestException when a promocode is already applied to the order', async () => {
    orderModel.findById.mockResolvedValue(
      makeOrder({ promocodeId: 'existing-promo' }),
    );

    await expect(
      service.applyPromocode('order-1', 'user-1', { code: 'SAVE20' }),
    ).rejects.toThrow(BadRequestException);
  });


  it('throws BadRequestException when lock cannot be acquired (concurrent request)', async () => {
    orderModel.findById.mockResolvedValue(makeOrder());
    promocodesService.findByCode.mockResolvedValue(makePromo());
    redisService.acquireLock.mockResolvedValue(null);

    await expect(
      service.applyPromocode('order-1', 'user-1', { code: 'SAVE20' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('throws BadRequestException when promo is inactive', async () => {
    orderModel.findById.mockResolvedValue(makeOrder());
    promocodesService.findByCode.mockResolvedValue(makePromo({ isActive: false }));

    await expect(
      service.applyPromocode('order-1', 'user-1', { code: 'SAVE20' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('throws BadRequestException when promo has not started yet (dateFrom in future)', async () => {
    orderModel.findById.mockResolvedValue(makeOrder());
    const tomorrow = new Date(Date.now() + 86_400_000);
    promocodesService.findByCode.mockResolvedValue(makePromo({ dateFrom: tomorrow }));

    await expect(
      service.applyPromocode('order-1', 'user-1', { code: 'SAVE20' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('throws BadRequestException when promo has expired (dateTo in past)', async () => {
    orderModel.findById.mockResolvedValue(makeOrder());
    const yesterday = new Date(Date.now() - 86_400_000);
    promocodesService.findByCode.mockResolvedValue(makePromo({ dateTo: yesterday }));

    await expect(
      service.applyPromocode('order-1', 'user-1', { code: 'SAVE20' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('throws BadRequestException when global usage limit is reached', async () => {
    orderModel.findById.mockResolvedValue(makeOrder());
    promocodesService.findByCode.mockResolvedValue(makePromo({ usageLimit: 10 }));
    promoUsageModel.countDocuments.mockResolvedValue(10);

    await expect(
      service.applyPromocode('order-1', 'user-1', { code: 'SAVE20' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('throws BadRequestException when per-user limit is reached', async () => {
    orderModel.findById.mockResolvedValue(makeOrder());

    promocodesService.findByCode.mockResolvedValue(
      makePromo({ usageLimit: null, perUserLimit: 1 }),
    );

    promoUsageModel.countDocuments.mockResolvedValue(1);

    await expect(
      service.applyPromocode('order-1', 'user-1', { code: 'SAVE20' }),
    ).rejects.toThrow(BadRequestException);
  });


  it('calculates discount correctly and returns finalAmount', async () => {
    orderModel.findById.mockResolvedValue(makeOrder({ amount: 1000 }));
    promocodesService.findByCode.mockResolvedValue(makePromo({ discountPercent: 20 }));

    const result = await service.applyPromocode('order-1', 'user-1', { code: 'SAVE20' });

    expect(result.discountAmount).toBe(200);  
    expect(result.finalAmount).toBe(800);      
  });

  it('allows unlimited usage when both limits are null', async () => {
    orderModel.findById.mockResolvedValue(makeOrder({ amount: 500 }));
    promocodesService.findByCode.mockResolvedValue(
      makePromo({ usageLimit: null, perUserLimit: null, discountPercent: 10 }),
    );

    const result = await service.applyPromocode('order-1', 'user-1', { code: 'SAVE20' });

    expect(result.discountAmount).toBe(50);
    expect(result.finalAmount).toBe(450);
    expect(promoUsageModel.countDocuments).not.toHaveBeenCalled();
  });


  it('always releases the lock even when validation throws', async () => {
    orderModel.findById.mockResolvedValue(makeOrder());
    promocodesService.findByCode.mockResolvedValue(makePromo({ isActive: false }));

    await expect(
      service.applyPromocode('order-1', 'user-1', { code: 'SAVE20' }),
    ).rejects.toThrow();

    expect(redisService.releaseLock).toHaveBeenCalledWith('promocode:promo-1', 'lock-token');
  });

  it('releases lock with the correct token on success', async () => {
    orderModel.findById.mockResolvedValue(makeOrder({ amount: 200 }));
    promocodesService.findByCode.mockResolvedValue(makePromo({ discountPercent: 5 }));

    await service.applyPromocode('order-1', 'user-1', { code: 'SAVE20' });

    expect(redisService.releaseLock).toHaveBeenCalledWith('promocode:promo-1', 'lock-token');
  });
});
