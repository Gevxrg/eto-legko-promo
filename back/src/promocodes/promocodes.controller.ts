import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBody } from '@nestjs/swagger';
import { PromocodesService } from './promocodes.service';
import { CreatePromocodeDto } from './dto/create-promocode.dto';
import { UpdatePromocodeDto } from './dto/update-promocode.dto';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth-guard';

@ApiTags('promocodes')
@UseGuards(JwtAuthGuard)
@Controller('promocodes')
export class PromocodesController {
  constructor(private promocodesService: PromocodesService) {}

  @Post()
  @ApiOperation({ summary: 'Создать новый промокод' })
  @ApiBody({ type: CreatePromocodeDto })
  @ApiResponse({ status: 201, description: 'Промокод создан и синхронизирован с ClickHouse' })
  @ApiResponse({ status: 409, description: 'Такой код уже существует' })
  create(@Body() dto: CreatePromocodeDto) {
    return this.promocodesService.create(dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Получить промокод по ID' })
  @ApiParam({ name: 'id', description: 'MongoDB ObjectId промокода' })
  @ApiResponse({ status: 200, description: 'Документ промокода' })
  @ApiResponse({ status: 404, description: 'Не найдено' })
  findOne(@Param('id') id: string) {
    return this.promocodesService.findById(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Обновить промокод' })
  @ApiParam({ name: 'id', description: 'MongoDB ObjectId промокода' })
  @ApiBody({ type: UpdatePromocodeDto })
  @ApiResponse({ status: 200, description: 'Обновлено и синхронизировано с ClickHouse' })
  @ApiResponse({ status: 404, description: 'Не найдено' })
  update(@Param('id') id: string, @Body() dto: UpdatePromocodeDto) {
    return this.promocodesService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Деактивировать промокод (мягкое удаление)' })
  @ApiParam({ name: 'id', description: 'MongoDB ObjectId промокода' })
  @ApiResponse({ status: 200, description: 'Деактивировано и синхронизировано с ClickHouse' })
  @ApiResponse({ status: 404, description: 'Не найдено' })
  deactivate(@Param('id') id: string) {
    return this.promocodesService.deactivate(id);
  }
}
