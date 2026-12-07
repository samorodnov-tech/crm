import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { OrderStatus, ServiceType } from '../../generated/prisma/enums.js';

export class CreateOrderDto {
  @ApiProperty({ example: 'Лендинг для акции' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  title: string;

  @ApiPropertyOptional({
    example: 'Одна страница, форма заявки, интеграция с ботом',
  })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @ApiProperty({ enum: ServiceType, example: ServiceType.SITE })
  @IsEnum(ServiceType)
  service: ServiceType;

  @ApiPropertyOptional({ enum: OrderStatus, default: OrderStatus.NEW })
  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;

  @ApiPropertyOptional({ example: 45000, description: 'Бюджет в рублях' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100_000_000)
  budget?: number;

  @ApiPropertyOptional({
    example: '2027-01-31',
    description: 'Дата в формате ISO',
  })
  @IsOptional()
  @IsDateString()
  deadline?: string;

  @ApiProperty({ example: 1, description: 'id клиента' })
  @IsInt()
  clientId: number;

  @ApiPropertyOptional({
    example: 2,
    description: 'id ответственного менеджера',
  })
  @IsOptional()
  @IsInt()
  managerId?: number;
}
