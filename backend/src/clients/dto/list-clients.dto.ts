import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsOptional } from 'class-validator';
import { ListQueryDto, toArray } from '../../common/pagination.js';
import { ClientSource } from '../../generated/prisma/enums.js';

export const CLIENT_SORT_FIELDS = ['createdAt', 'name'] as const;

export class ListClientsDto extends ListQueryDto {
  @ApiPropertyOptional({ enum: ClientSource, isArray: true })
  @IsOptional()
  @Transform(toArray)
  @IsEnum(ClientSource, { each: true })
  source?: ClientSource[];

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  managerId?: number;

  @ApiPropertyOptional({ enum: CLIENT_SORT_FIELDS, default: 'createdAt' })
  @IsOptional()
  @IsIn(CLIENT_SORT_FIELDS)
  sortBy: (typeof CLIENT_SORT_FIELDS)[number] = 'createdAt';
}
