import { Injectable } from '@nestjs/common';
import { ClickhouseService } from '../clickhouse/clickhouse.service';
import { RedisService } from '../redis/redis.service';
import { TableQueryDto } from './dto/table-query.dto';

// Типы для ответов ClickHouse
interface UserRow {
  id: string;
  email: string;
  name: string;
  phone: string;
  isActive: string;
  createdAt: string;
  totalOrders: string;
  totalSpent: string;
  totalDiscount: string;
  promocodesUsed: string;
}

interface PromocodeRow {
  id: string;
  code: string;
  discountPercent: string;
  usageLimit: string;
  perUserLimit: string;
  isActive: string;
  createdAt: string;
  totalUsages: string;
  totalRevenue: string;
  totalDiscount: string;
  uniqueUsers: string;
}

interface UsageRow {
  id: string;
  promocodeCode: string;
  userEmail: string;
  userName: string;
  orderId: string;
  discountAmount: string;
  usedAt: string;
}

@Injectable()
export class AnalyticsService {
  constructor(
    private clickhouseService: ClickhouseService,
    private redisService: RedisService,
  ) {}

  async getUsers(query: TableQueryDto) {
    const cacheKey = `analytics:users:${JSON.stringify(query)}`;

    const cached = await this.redisService.get<unknown>(cacheKey);
    if (cached) return cached;

    const { offset, limit, dateFrom, dateTo } = this.buildQueryParts(
      query,
      'createdAt',
    );

    const params: Record<string, unknown> = { limit, offset };

    let dateFilter = '';
    if (dateFrom) {
      dateFilter +=
        ' AND createdAt >= parseDateTimeBestEffort({dateFrom: String})';
      params.dateFrom = dateFrom;
    }
    if (dateTo) {
      dateFilter +=
        ' AND createdAt <= parseDateTimeBestEffort({dateTo: String})';
      params.dateTo = dateTo;
    }

    let searchFilter = '';
    if (query.search) {
      searchFilter = ` AND (email ILIKE {search: String}
                       OR name ILIKE {search: String})`;
      params.search = `%${query.search}%`;
    }

    const allowedUserSortColumns: Record<string, string> = {
      createdAt: 'u.createdAt',
      email: 'u.email',
      name: 'u.name',
      totalOrders: 'totalOrders',
      totalSpent: 'totalSpent',
      totalDiscount: 'totalDiscount',
      promocodesUsed: 'promocodesUsed',
    };
    const userSortColumn =
      query.sortBy && allowedUserSortColumns[query.sortBy]
        ? allowedUserSortColumns[query.sortBy]
        : 'u.createdAt';
    const userSortDir = query.sortOrder === 'asc' ? 'ASC' : 'DESC';
    const userOrderBy = `${userSortColumn} ${userSortDir}`;

    const sql = `
      SELECT
        u.id,
        u.email,
        u.name,
        u.phone,
        u.isActive,
        u.createdAt,
        countMerge(o.totalOrders)   AS totalOrders,
        sumMerge(o.totalSpent)      AS totalSpent,
        sumMerge(o.totalDiscount)   AS totalDiscount,
        countMerge(o.promocodesUsed) AS promocodesUsed
      FROM (
        SELECT * FROM users FINAL
        WHERE 1=1 ${dateFilter} ${searchFilter}
      ) u
      LEFT JOIN (
        SELECT
          userId,
          countState()              AS totalOrders,
          sumState(amount)          AS totalSpent,
          sumState(discountAmount)  AS totalDiscount,
          countStateIf(promocodeId != '') AS promocodesUsed
        FROM orders FINAL
        GROUP BY userId
      ) o ON u.id = o.userId
      GROUP BY u.id, u.email, u.name, u.phone, u.isActive, u.createdAt
      ORDER BY ${userOrderBy}
      LIMIT {limit: UInt32}
      OFFSET {offset: UInt32}
    `;

    const countSql = `
      SELECT count() AS count
      FROM users FINAL
      WHERE 1=1 ${dateFilter} ${searchFilter}
    `;

    const [rows, total] = await Promise.all([
      this.clickhouseService.query<UserRow>(sql, params),
      this.clickhouseService.queryCount(countSql, params),
    ]);

    const result = {
      data: rows.map((r) => ({
        id: r.id,
        email: r.email,
        name: r.name,
        phone: r.phone,
        isActive: r.isActive == '1',
        createdAt: r.createdAt,
        totalOrders: parseInt(r.totalOrders),
        totalSpent: parseFloat(r.totalSpent),
        totalDiscount: parseFloat(r.totalDiscount),
        promocodesUsed: parseInt(r.promocodesUsed),
      })),
      total,
      page: query.page ?? 1,
      pageSize: query.pageSize ?? 10,
      totalPages: Math.ceil(total / (query.pageSize ?? 10)),
    };

    await this.redisService.set(cacheKey, result, 60);

    return result;
  }

  async getPromocodes(query: TableQueryDto) {
    const cacheKey = `analytics:promocodes:${JSON.stringify(query)}`;
    const cached = await this.redisService.get<unknown>(cacheKey);
    if (cached) return cached;

    const { offset, limit, dateFrom, dateTo } = this.buildQueryParts(
      query,
      'createdAt',
    );

    const params: Record<string, unknown> = { limit, offset };

    let dateFilter = '';
    if (dateFrom) {
      dateFilter +=
        ' AND createdAt >= parseDateTimeBestEffort({dateFrom: String})';
      params.dateFrom = dateFrom;
    }
    if (dateTo) {
      dateFilter +=
        ' AND createdAt <= parseDateTimeBestEffort({dateTo: String})';
      params.dateTo = dateTo;
    }

    let searchFilter = '';
    if (query.search) {
      searchFilter = ' AND code ILIKE {search: String}';
      params.search = `%${query.search}%`;
    }

    const allowedSortColumns: Record<string, string> = {
      createdAt: 'p.createdAt',
      code: 'p.code',
      discountPercent: 'p.discountPercent',
      totalUsages: 'totalUsages',
      totalRevenue: 'totalRevenue',
      totalDiscount: 'totalDiscount',
      uniqueUsers: 'uniqueUsers',
    };

    const sortColumn =
      query.sortBy && allowedSortColumns[query.sortBy]
        ? allowedSortColumns[query.sortBy]
        : 'p.createdAt';

    const sortDir = query.sortOrder === 'asc' ? 'ASC' : 'DESC';

    const sql = `
    SELECT
      p.id,
      p.code,
      p.discountPercent,
      p.usageLimit,
      p.perUserLimit,
      p.isActive,
      p.createdAt,
      count(pu.id)            AS totalUsages,
      sum(o.amount)           AS totalRevenue,
      sum(pu.discountAmount)  AS totalDiscount,
      uniq(pu.userId)         AS uniqueUsers
    FROM (
      SELECT * FROM promocodes FINAL
      WHERE 1=1 ${dateFilter} ${searchFilter}
    ) p
    LEFT JOIN promo_usages pu ON p.id = pu.promocodeId
    LEFT JOIN orders o ON pu.orderId = o.id
    GROUP BY p.id, p.code, p.discountPercent, p.usageLimit,
             p.perUserLimit, p.isActive, p.createdAt
    ORDER BY ${sortColumn} ${sortDir}
    LIMIT {limit: UInt32}
    OFFSET {offset: UInt32}
  `;

    const countSql = `
    SELECT count() AS count
    FROM promocodes FINAL
    WHERE 1=1
    ${dateFrom ? 'AND createdAt >= parseDateTimeBestEffort({dateFrom: String})' : ''}
    ${dateTo ? 'AND createdAt <= parseDateTimeBestEffort({dateTo: String})' : ''}
    ${query.search ? 'AND code ILIKE {search: String}' : ''}
  `;

    const [rows, total] = await Promise.all([
      this.clickhouseService.query<PromocodeRow>(sql, params),
      this.clickhouseService.queryCount(countSql, params),
    ]);

    const result = {
      data: rows.map((r) => ({
        id: r.id,
        code: r.code,
        discountPercent: parseFloat(r.discountPercent),
        usageLimit: r.usageLimit ? parseInt(r.usageLimit) : null,
        perUserLimit: r.perUserLimit ? parseInt(r.perUserLimit) : null,
        isActive: r.isActive == '1',
        createdAt: r.createdAt,
        totalUsages: parseInt(r.totalUsages),
        totalRevenue: parseFloat(r.totalRevenue ?? '0'),
        totalDiscount: parseFloat(r.totalDiscount ?? '0'),
        uniqueUsers: parseInt(r.uniqueUsers),
      })),
      total,
      page: query.page ?? 1,
      pageSize: query.pageSize ?? 10,
      totalPages: Math.ceil(total / (query.pageSize ?? 10)),
    };

    await this.redisService.set(cacheKey, result, 60);
    return result;
  }

  async getUsages(query: TableQueryDto) {
    const cacheKey = `analytics:usages:${JSON.stringify(query)}`;
    const cached = await this.redisService.get<unknown>(cacheKey);
    if (cached) return cached;

    const { offset, limit, dateFrom, dateTo, orderBy } = this.buildQueryParts(
      query,
      'usedAt',
    );

    const params: Record<string, unknown> = { limit, offset };

    let dateFilter = '';
    if (dateFrom) {
      dateFilter += ' AND usedAt >= parseDateTimeBestEffort({dateFrom: String})';
      params.dateFrom = dateFrom;
    }
    if (dateTo) {
      dateFilter += ' AND usedAt <= parseDateTimeBestEffort({dateTo: String})';
      params.dateTo = dateTo;
    }

    let searchFilter = '';
    if (query.search) {
      searchFilter = ` AND (promocodeCode ILIKE {search: String}
                       OR userEmail ILIKE {search: String}
                       OR userName ILIKE {search: String})`;
      params.search = `%${query.search}%`;
    }

    const sql = `
      SELECT
        id,
        promocodeCode,
        userEmail,
        userName,
        orderId,
        discountAmount,
        usedAt
      FROM promo_usages
      WHERE 1=1 ${dateFilter} ${searchFilter}
      ORDER BY ${orderBy}
      LIMIT {limit: UInt32}
      OFFSET {offset: UInt32}
    `;

    const countSql = `
      SELECT count() AS count
      FROM promo_usages
      WHERE 1=1 ${dateFilter} ${searchFilter}
    `;

    const [rows, total] = await Promise.all([
      this.clickhouseService.query<UsageRow>(sql, params),
      this.clickhouseService.queryCount(countSql, params),
    ]);

    const result = {
      data: rows.map((r) => ({
        id: r.id,
        promocodeCode: r.promocodeCode,
        userEmail: r.userEmail,
        userName: r.userName,
        orderId: r.orderId,
        discountAmount: parseFloat(r.discountAmount),
        usedAt: r.usedAt,
      })),
      total,
      page: query.page ?? 1,
      pageSize: query.pageSize ?? 10,
      totalPages: Math.ceil(total / (query.pageSize ?? 10)),
    };

    await this.redisService.set(cacheKey, result, 60);
    return result;
  }

  private buildQueryParts(query: TableQueryDto, defaultSort: string) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 10;
    const offset = (page - 1) * pageSize;
    const limit = pageSize;

    const dateFrom = query.dateFrom ?? null;
    const dateTo = query.dateTo ?? null;

    const allowedSortColumns: Record<string, string> = {
      createdAt: 'createdAt',
      email: 'email',
      name: 'name',
      totalSpent: 'totalSpent',
      totalOrders: 'totalOrders',
      totalUsages: 'totalUsages',
      totalRevenue: 'totalRevenue',
      discountAmount: 'discountAmount',
      usedAt: 'usedAt',
      code: 'code',
    };

    const sortColumn =
      query.sortBy && allowedSortColumns[query.sortBy]
        ? allowedSortColumns[query.sortBy]
        : defaultSort;

    const sortDir = query.sortOrder === 'asc' ? 'ASC' : 'DESC';
    const orderBy = `${sortColumn} ${sortDir}`;

    return { offset, limit, dateFrom, dateTo, orderBy };
  }
}
