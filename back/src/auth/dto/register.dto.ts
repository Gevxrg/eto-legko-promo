import { IsEmail, IsString, MinLength, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty({ example: 'user@example.com', description: 'Valid email address' })
  @IsEmail({}, { message: 'Некорректный email' })
  email: string;

  @ApiProperty({ example: 'Ivan Petrov', minLength: 2 })
  @IsString()
  @MinLength(2, { message: 'Имя минимум 2 символа' })
  name: string;

  @ApiProperty({ example: '+79001234567', description: '10–15 digits, optional + prefix' })
  @Matches(/^\+?[0-9]{10,15}$/, { message: 'Некорректный номер телефона' })
  phone: string;

  @ApiProperty({ example: 'secret123', minLength: 6 })
  @IsString()
  @MinLength(6, { message: 'Пароль минимум 6 символов' })
  password: string;
}
