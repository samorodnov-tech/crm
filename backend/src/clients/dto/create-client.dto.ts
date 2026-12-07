import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { ClientSource } from '../../generated/prisma/enums.js';

/** Какие поля можно прислать при создании клиента и какие у них правила */
export class CreateClientDto {
  @ApiProperty({ example: 'Анна Смирнова' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({ example: 'Кофейня «Зерно»' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  company?: string;

  @ApiPropertyOptional({ example: 'anna@example.com' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: '+7 912 345-67-89' })
  @IsOptional()
  @Matches(/^\+?[\d\s()-]{7,20}$/, {
    message: 'phone: только цифры, пробелы, скобки, дефисы и +',
  })
  phone?: string;

  @ApiPropertyOptional({ example: '@anna_coffee' })
  @IsOptional()
  @Matches(/^@?[a-zA-Z0-9_]{5,32}$/, {
    message: 'telegram: username из 5–32 латинских букв, цифр и _',
  })
  telegram?: string;

  @ApiPropertyOptional({
    example: '123456789',
    description: 'id пользователя в Telegram, строкой',
  })
  @IsOptional()
  @Matches(/^\d{1,20}$/, { message: 'telegramUserId: строка из цифр' })
  telegramUserId?: string;

  @ApiPropertyOptional({ enum: ClientSource, default: ClientSource.OTHER })
  @IsOptional()
  @IsEnum(ClientSource)
  source?: ClientSource;

  @ApiPropertyOptional({ example: 'Хочет лендинг к открытию второй точки' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  @ApiPropertyOptional({
    example: 2,
    description: 'id ответственного менеджера',
  })
  @IsOptional()
  @IsInt()
  managerId?: number;
}
