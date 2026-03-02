import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';
import { TableQueryDto } from './dto/table-query.dto';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth-guard';

@ApiTags('analytics')
@UseGuards(JwtAuthGuard)
@Controller('analytics')
export class AnalyticsController {
  constructor(private analyticsService: AnalyticsService) {}

  @Get('users')
  @ApiOperation({ summary: 'Таблица пользователей с агрегированными метриками заказов и промокодов (ClickHouse)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'] })
  @ApiQuery({ name: 'dateFrom', required: false, type: String, description: 'Дата в формате ISO' })
  @ApiQuery({ name: 'dateTo', required: false, type: String, description: 'Дата в формате ISO' })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiResponse({ status: 200, description: 'Пагинированный список пользователей с totalOrders, totalSpent и т.д.' })
  getUsers(@Query() query: TableQueryDto) {
    return this.analyticsService.getUsers(query);
  }

  @Get('promocodes')
  @ApiOperation({ summary: 'Таблица промокодов с метриками использования (ClickHouse)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'] })
  @ApiQuery({ name: 'dateFrom', required: false, type: String })
  @ApiQuery({ name: 'dateTo', required: false, type: String })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiResponse({ status: 200, description: 'Пагинированный список промокодов с totalUsages, totalRevenue, uniqueUsers' })
  getPromocodes(@Query() query: TableQueryDto) {
    return this.analyticsService.getPromocodes(query);
  }

  @Get('usages')
  @ApiOperation({ summary: 'Таблица истории использования промокодов (ClickHouse)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'] })
  @ApiQuery({ name: 'dateFrom', required: false, type: String })
  @ApiQuery({ name: 'dateTo', required: false, type: String })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiResponse({ status: 200, description: 'Пагинированный список записей с email пользователя, кодом промокода и скидкой' })
  getUsages(@Query() query: TableQueryDto) {
    return this.analyticsService.getUsages(query);
  }
}
