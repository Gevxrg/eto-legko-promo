import { IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ApplyPromocodeDto {
  @ApiProperty({ example: 'SUMMER2024', description: 'Promocode to apply to the order' })
  @IsString()
  @MinLength(1)
  code: string;
}
