import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { ServiceType } from '../../generated/prisma/enums.js';

/** Заявка из Telegram-бота: то, что клиент ответил в форме или калькуляторе */
export class CreateLeadDto {
  @ApiProperty({
    example: '123456789',
    description:
      'id пользователя в Telegram: по нему бот не плодит дубли клиентов',
  })
  @Matches(/^\d{1,20}$/, { message: 'telegramUserId: только цифры' })
  telegramUserId: string;

  @ApiPropertyOptional({ example: 'anna_coffee', description: 'без @' })
  @IsOptional()
  @Matches(/^[A-Za-z0-9_]{3,32}$/, { message: 'username: латиница, цифры и _' })
  username?: string;

  @ApiProperty({ example: 'Анна' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @ApiProperty({ enum: ServiceType, example: ServiceType.SITE })
  @IsEnum(ServiceType)
  service: ServiceType;

  @ApiProperty({ example: 'Нужен сайт для кофейни с меню и онлайн-заказом' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  description: string;

  @ApiProperty({
    example: '+7 912 345-67-89',
    description: 'телефон, email или @username — как клиент ответил боту',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  contact: string;

  @ApiPropertyOptional({
    example: '30–80 тыс. ₽',
    description: 'вариант бюджета из бота',
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  budget?: string;
}
