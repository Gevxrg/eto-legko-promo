import { IsNumber, IsPositive } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateOrderDto {
  @ApiProperty({ example: 1500, description: 'Order amount in currency units', minimum: 0.01 })
  @IsNumber()
  @IsPositive({ message: 'Сумма заказа должна быть положительной' })
  amount: number;
}
