import { useSearchParams } from 'react-router'
import { STATUSES, type OrderStatus, type ServiceType } from '../lib/types'

export type SortBy = 'createdAt' | 'budget' | 'deadline' | 'title'
export type SortOrder = 'asc' | 'desc'

/**
 * Фильтры живут в адресе страницы (?status=NEW&page=2), а не в useState:
 * ссылку можно отправить коллеге, а кнопка «Назад» в браузере отменяет последний фильтр.
 */
export function useOrderFilters() {
  const [params, setParams] = useSearchParams()

  const filters = {
    status: (params.get('status')?.split(',') ?? []).filter((s): s is OrderStatus =>
      STATUSES.includes(s as OrderStatus),
    ),
    service: (params.get('service') ?? '') as ServiceType | '',
    search: params.get('search') ?? '',
    sortBy: (params.get('sortBy') ?? 'createdAt') as SortBy,
    sortOrder: (params.get('sortOrder') ?? 'desc') as SortOrder,
    page: Math.max(1, Number(params.get('page')) || 1),
  }

  /** Меняем часть фильтров; любой новый фильтр возвращает на первую страницу */
  const update = (patch: Partial<typeof filters>) => {
    const next = { ...filters, page: 1, ...patch }
    const query = new URLSearchParams()
    if (next.status.length) query.set('status', next.status.join(','))
    if (next.service) query.set('service', next.service)
    if (next.search) query.set('search', next.search)
    if (next.sortBy !== 'createdAt') query.set('sortBy', next.sortBy)
    if (next.sortOrder !== 'desc') query.set('sortOrder', next.sortOrder)
    if (next.page > 1) query.set('page', String(next.page))
    setParams(query, { replace: 'search' in patch }) // набор текста не засоряет историю браузера
  }

  const isFiltered =
    filters.status.length > 0 || Boolean(filters.service) || Boolean(filters.search)

  return { filters, update, reset: () => setParams({}), isFiltered }
}
