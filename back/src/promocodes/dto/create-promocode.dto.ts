import { IsString, IsNumber, Min, Max, IsOptional, IsDateString, IsPositive } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreatePromocodeDto {
  @ApiProperty({ example: 'SUMMER2024', description: 'Unique code (stored uppercase)' })
  @IsString()
  code: string;

  @ApiProperty({ example: 20, minimum: 1, maximum: 100, description: 'Discount percentage' })
  @IsNumber()
  @Min(1)
  @Max(100)
  discountPercent: number;

  @ApiPropertyOptional({ example: 100, description: 'Total usage limit (null = unlimited)' })
  @IsOptional()
  @IsNumber()
  @IsPositive()
  usageLimit?: number;

  @ApiPropertyOptional({ example: 1, description: 'Per-user usage limit (null = unlimited)' })
  @IsOptional()
  @IsNumber()
  @IsPositive()
  perUserLimit?: number;

  @ApiPropertyOptional({ example: '2024-06-01T00:00:00.000Z', description: 'Validity start (ISO date)' })
  @IsOptional()
  @IsDateString()
  dateFrom?: string;

  @ApiPropertyOptional({ example: '2024-08-31T23:59:59.000Z', description: 'Validity end (ISO date)' })
  @IsOptional()
  @IsDateString()
  dateTo?: string;
}
