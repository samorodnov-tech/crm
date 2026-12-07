import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

/**
 * Общие параметры списков: ?page=2&limit=20&search=кофе&sortOrder=asc
 * Из URL всё приходит строками, @Type(() => Number) превращает "2" в 2.
 */
export class ListQueryDto {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100) // без верхней границы кто-то попросит limit=1000000 и положит сервер
  limit: number = 20;

  @ApiPropertyOptional({ description: 'Поиск по тексту, без учёта регистра' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() || undefined : value,
  )
  search?: string;

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder: 'asc' | 'desc' = 'desc';
}

/** Ответ любого списка: сами записи + сведения для пагинации на фронте */
export interface Paginated<T> {
  data: T[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

export function paginate<T>(
  data: T[],
  total: number,
  { page, limit }: ListQueryDto,
): Paginated<T> {
  return {
    data,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

/** skip/take для Prisma: страница 3 по 20 записей → пропустить 40, взять 20 */
export const pageArgs = ({ page, limit }: ListQueryDto) => ({
  skip: (page - 1) * limit,
  take: limit,
});

/** ?status=NEW,IN_PROGRESS или ?status=NEW&status=IN_PROGRESS → ['NEW', 'IN_PROGRESS'] */
export const toArray = ({ value }: { value: unknown }) =>
  value === undefined
    ? undefined
    : (Array.isArray(value) ? value : [value])
        .flatMap((v) => String(v).split(','))
        .filter(Boolean);
