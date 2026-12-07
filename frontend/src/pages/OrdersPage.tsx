import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Pagination } from '../components/Pagination'
import { Pipeline } from '../components/Pipeline'
import { StatusSelect } from '../components/StatusSelect'
import { api, toQuery } from '../lib/api'
import { formatDate, formatMoney } from '../lib/format'
import { invalidateCrm } from '../lib/invalidate'
import {
  SERVICE_LABEL,
  type DashboardStats,
  type Order,
  type OrderStatus,
  type Paginated,
  type ServiceType,
} from '../lib/types'
import { useDebounced } from '../lib/useDebounced'
import { useOrderFilters, type SortBy } from './useOrderFilters'

const PAGE_SIZE = 15

export function OrdersPage() {
  const queryClient = useQueryClient()
  const { filters, update, reset, isFiltered } = useOrderFilters()

  // Поле поиска отвечает сразу, а в адрес и запрос текст попадает после паузы
  const [searchInput, setSearchInput] = useState(filters.search)
  const debouncedSearch = useDebounced(searchInput)
  useEffect(() => {
    if (debouncedSearch.trim() !== filters.search) update({ search: debouncedSearch.trim() })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- реагируем только на новый текст
  }, [debouncedSearch])

  // Ключ запроса содержит все фильтры: другие фильтры → другой кэш → новый запрос
  const orders = useQuery({
    queryKey: ['orders', filters],
    queryFn: () =>
      api<Paginated<Order>>(
        `/orders${toQuery({
          status: filters.status,
          service: filters.service,
          search: filters.search,
          sortBy: filters.sortBy,
          sortOrder: filters.sortOrder,
          page: filters.page,
          limit: PAGE_SIZE,
        })}`,
      ),
    placeholderData: keepPreviousData, // при смене страницы старая таблица видна, пока грузится новая
  })

  const stats = useQuery({
    queryKey: ['stats'],
    queryFn: () => api<DashboardStats>('/stats/dashboard'),
  })

  const changeStatus = useMutation({
    mutationFn: ({ id, status }: { id: number; status: OrderStatus }) =>
      api<Order>(`/orders/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    // После изменения помечаем списки и воронку устаревшими — TanStack Query перезапросит их сам
    onSuccess: () => invalidateCrm(queryClient),
  })

  const toggleStatus = (status: OrderStatus) =>
    update({
      status: filters.status.includes(status)
        ? filters.status.filter((s) => s !== status)
        : [...filters.status, status],
    })

  const sortBy = (field: SortBy) =>
    update({
      sortBy: field,
      sortOrder: filters.sortBy === field && filters.sortOrder === 'desc' ? 'asc' : 'desc',
    })

  const resetAll = () => {
    setSearchInput('')
    reset()
  }

  return (
    <>
      <h1 className="font-display text-2xl font-semibold tracking-tight">Заказы</h1>

      {stats.data && (
        <Pipeline stats={stats.data.byStatus} selected={filters.status} onToggle={toggleStatus} />
      )}

      <div className="mt-6 flex flex-wrap items-end gap-3">
        <label className="min-w-60 flex-1">
          <span className="sr-only">Поиск</span>
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Поиск по заказу, клиенту или компании"
            className="w-full rounded-lg border border-line bg-white px-3 py-2"
          />
        </label>
        <label>
          <span className="sr-only">Услуга</span>
          <select
            value={filters.service}
            onChange={(e) => update({ service: e.target.value as ServiceType | '' })}
            className="rounded-lg border border-line bg-white px-3 py-2"
          >
            <option value="">Все услуги</option>
            {Object.entries(SERVICE_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        {isFiltered && (
          <button
            type="button"
            onClick={resetAll}
            className="px-2 py-2 text-sm text-accent hover:underline"
          >
            Сбросить фильтры
          </button>
        )}
      </div>

      {changeStatus.error && (
        <p role="alert" className="mt-4 text-sm text-red-700">
          Статус не изменён: {changeStatus.error.message}
        </p>
      )}

      <div className="mt-4 overflow-x-auto rounded-xl border border-line bg-white">
        <table className="w-full min-w-[56rem] text-left text-[0.95rem]">
          <thead className="border-b border-line text-sm text-muted">
            <tr>
              <SortHeader field="title" label="Заказ" filters={filters} onSort={sortBy} />
              <th className="px-4 py-3 font-normal">Услуга</th>
              <th className="px-4 py-3 font-normal">Статус</th>
              <SortHeader
                field="budget"
                label="Бюджет"
                filters={filters}
                onSort={sortBy}
                align="right"
              />
              <SortHeader field="deadline" label="Дедлайн" filters={filters} onSort={sortBy} />
              <th className="px-4 py-3 font-normal">Менеджер</th>
              <SortHeader field="createdAt" label="Создан" filters={filters} onSort={sortBy} />
            </tr>
          </thead>
          <tbody className={orders.isPlaceholderData ? 'opacity-60 transition-opacity' : ''}>
            {orders.isLoading &&
              Array.from({ length: 6 }, (_, i) => (
                <tr key={i} className="border-b border-line last:border-0">
                  <td colSpan={7} className="px-4 py-4">
                    <div className="h-4 w-2/3 animate-pulse rounded bg-paper" />
                  </td>
                </tr>
              ))}

            {orders.data?.data.map((order) => (
              <tr key={order.id} className="border-b border-line last:border-0 hover:bg-paper/60">
                <td className="px-4 py-3">
                  <p className="font-medium">{order.title}</p>
                  <p className="text-sm text-muted">
                    <Link to={`/clients/${order.client.id}`} className="hover:text-accent">
                      {order.client.name}
                    </Link>
                    {order.client.company && `, ${order.client.company}`}
                  </p>
                </td>
                <td className="px-4 py-3 text-sm">{SERVICE_LABEL[order.service]}</td>
                <td className="px-2 py-3">
                  <StatusSelect
                    label={`Статус заказа «${order.title}»`}
                    value={order.status}
                    disabled={changeStatus.isPending && changeStatus.variables?.id === order.id}
                    onChange={(status) => changeStatus.mutate({ id: order.id, status })}
                  />
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{formatMoney(order.budget)}</td>
                <td className="px-4 py-3 text-sm tabular-nums">{formatDate(order.deadline)}</td>
                <td className="px-4 py-3 text-sm">{order.manager?.name ?? '—'}</td>
                <td className="px-4 py-3 text-sm text-muted tabular-nums">
                  {formatDate(order.createdAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {orders.data?.meta.total === 0 && (
          <div className="px-6 py-12 text-center">
            <p className="font-medium">Таких заказов нет</p>
            <p className="mt-1 text-sm text-muted">
              Измените запрос или сбросьте фильтры, чтобы увидеть все заказы.
            </p>
            <button
              type="button"
              onClick={resetAll}
              className="mt-4 text-sm text-accent hover:underline"
            >
              Сбросить фильтры
            </button>
          </div>
        )}

        {orders.error && (
          <div role="alert" className="px-6 py-12 text-center">
            <p className="font-medium">Не удалось загрузить заказы</p>
            <p className="mt-1 text-sm text-muted">{orders.error.message}</p>
            <button
              type="button"
              onClick={() => orders.refetch()}
              className="mt-4 text-sm text-accent hover:underline"
            >
              Повторить
            </button>
          </div>
        )}
      </div>

      {orders.data && <Pagination meta={orders.data.meta} onPage={(page) => update({ page })} />}
    </>
  )
}

interface SortHeaderProps {
  field: SortBy
  label: string
  filters: { sortBy: SortBy; sortOrder: 'asc' | 'desc' }
  onSort: (field: SortBy) => void
  align?: 'right'
}

/** Заголовок-кнопка: клик сортирует, повторный клик меняет направление */
function SortHeader({ field, label, filters, onSort, align }: SortHeaderProps) {
  const active = filters.sortBy === field
  return (
    <th
      className={`px-4 py-3 font-normal ${align === 'right' ? 'text-right' : ''}`}
      aria-sort={active ? (filters.sortOrder === 'asc' ? 'ascending' : 'descending') : 'none'}
    >
      <button
        type="button"
        onClick={() => onSort(field)}
        className={`inline-flex items-center gap-1 hover:text-ink ${active ? 'font-medium text-ink' : ''}`}
      >
        {label}
        <span aria-hidden className={active ? '' : 'invisible'}>
          {filters.sortOrder === 'asc' ? '↑' : '↓'}
        </span>
      </button>
    </th>
  )
}
