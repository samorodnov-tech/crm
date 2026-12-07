import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsDateString, IsEnum, IsIn, IsInt, IsOptional } from 'class-validator';
import { ListQueryDto, toArray } from '../../common/pagination.js';
import { OrderStatus, ServiceType } from '../../generated/prisma/enums.js';

export const ORDER_SORT_FIELDS = [
  'createdAt',
  'budget',
  'deadline',
  'status',
  'title',
] as const;

export class ListOrdersDto extends ListQueryDto {
  @ApiPropertyOptional({
    enum: OrderStatus,
    isArray: true,
    description: 'Можно несколько: NEW,IN_PROGRESS',
  })
  @IsOptional()
  @Transform(toArray)
  @IsEnum(OrderStatus, { each: true })
  status?: OrderStatus[];

  @ApiPropertyOptional({ enum: ServiceType, isArray: true })
  @IsOptional()
  @Transform(toArray)
  @IsEnum(ServiceType, { each: true })
  service?: ServiceType[];

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  clientId?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  managerId?: number;

  @ApiPropertyOptional({
    example: '2026-09-01',
    description: 'Создан не раньше',
  })
  @IsOptional()
  @IsDateString()
  dateFrom?: string;

  @ApiPropertyOptional({
    example: '2026-12-31',
    description: 'Создан не позже (включительно)',
  })
  @IsOptional()
  @IsDateString()
  dateTo?: string;

  @ApiPropertyOptional({ enum: ORDER_SORT_FIELDS, default: 'createdAt' })
  @IsOptional()
  @IsIn(ORDER_SORT_FIELDS)
  sortBy: (typeof ORDER_SORT_FIELDS)[number] = 'createdAt';
}
