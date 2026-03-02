import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { createClient, ClickHouseClient } from '@clickhouse/client';

@Injectable()
export class ClickhouseService implements OnModuleInit {
  private client: ClickHouseClient;
  private readonly logger = new Logger(ClickhouseService.name);

  async onModuleInit() {
    this.client = createClient({
      url: process.env.CLICKHOUSE_HOST,
      database: process.env.CLICKHOUSE_DB,
      username: process.env.CLICKHOUSE_USER,
      password: process.env.CLICKHOUSE_PASSWORD,
    });

    await this.initTables();
  }

  private async initTables() {
    this.logger.log('Initializing ClickHouse tables...');

    await this.client.command({
      query: `
        CREATE TABLE IF NOT EXISTS users (
          id String,
          email String,
          name String,
          phone String,
          isActive UInt8,
          createdAt DateTime,
          updatedAt DateTime
        ) ENGINE = ReplacingMergeTree(updatedAt)
        ORDER BY id
      `,
    });

    await this.client.command({
      query: `
        CREATE TABLE IF NOT EXISTS promocodes (
          id String,
          code String,
          discountPercent Float64,
          usageLimit Nullable(Int32),
          perUserLimit Nullable(Int32),
          dateFrom Nullable(DateTime),
          dateTo Nullable(DateTime),
          isActive UInt8,
          createdAt DateTime,
          updatedAt DateTime
        ) ENGINE = ReplacingMergeTree(updatedAt)
        ORDER BY id
      `,
    });

    await this.client.command({
      query: `
        CREATE TABLE IF NOT EXISTS orders (
          id String,
          userId String,
          userEmail String,
          userName String,
          amount Float64,
          discountAmount Float64,
          promocodeId String,
          promocodeCode String,
          createdAt DateTime,
          updatedAt DateTime
        ) ENGINE = ReplacingMergeTree(updatedAt)
        ORDER BY id
      `,
    });

    await this.client.command({
      query: `
        CREATE TABLE IF NOT EXISTS promo_usages (
          id String,
          promocodeId String,
          promocodeCode String,
          userId String,
          userEmail String,
          userName String,
          orderId String,
          discountAmount Float64,
          usedAt DateTime
        ) ENGINE = ReplacingMergeTree(usedAt)
        ORDER BY id
      `,
    });

    this.logger.log('ClickHouse tables ready!');
  }

  async insert<T extends Record<string, unknown>>(
    table: string,
    values: T[],
    retries = 3,
  ): Promise<void> {
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        await this.client.insert({ table, values, format: 'JSONEachRow' });
        return;
      } catch (err) {
        if (attempt === retries) throw err;
        const delay = 200 * attempt;
        this.logger.warn(
          `ClickHouse insert into "${table}" failed (attempt ${attempt}/${retries}), retrying in ${delay}ms`,
        );
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  async query<T>(sql: string, params?: Record<string, unknown>): Promise<T[]> {
    const result = await this.client.query({
      query: sql,
      query_params: params,
      format: 'JSONEachRow',
    });
    return result.json<T>();
  }

  async queryCount(sql: string, params?: Record<string, unknown>): Promise<number> {
    const rows = await this.query<{ count: string }>(sql, params);
    return parseInt(rows[0]?.count ?? '0', 10);
  }
}