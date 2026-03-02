import { IsOptional, IsNumber, Min, Max, IsDateString, IsBoolean, IsPositive } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdatePromocodeDto {
  @ApiPropertyOptional({ example: 15, minimum: 1, maximum: 100 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  discountPercent?: number;

  @ApiPropertyOptional({ example: 200, description: 'New total usage limit' })
  @IsOptional()
  @IsNumber()
  @IsPositive()
  usageLimit?: number;

  @ApiPropertyOptional({ example: 2, description: 'New per-user usage limit' })
  @IsOptional()
  @IsNumber()
  @IsPositive()
  perUserLimit?: number;

  @ApiPropertyOptional({ example: '2024-09-01T00:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  dateFrom?: string;

  @ApiPropertyOptional({ example: '2024-12-31T23:59:59.000Z' })
  @IsOptional()
  @IsDateString()
  dateTo?: string;

  @ApiPropertyOptional({ example: false, description: 'Set to false to deactivate' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
