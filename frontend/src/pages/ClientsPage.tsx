import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Pagination } from '../components/Pagination'
import { api, toQuery } from '../lib/api'
import { formatDate, plural } from '../lib/format'
import { SOURCE_LABEL, type Client, type ClientSource, type Paginated } from '../lib/types'
import { useDebounced } from '../lib/useDebounced'

const PAGE_SIZE = 15

export function ClientsPage() {
  const [params, setParams] = useSearchParams()
  const search = params.get('search') ?? ''
  const source = (params.get('source') ?? '') as ClientSource | ''
  const page = Math.max(1, Number(params.get('page')) || 1)

  const setFilter = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(patch)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    if (!('page' in patch)) next.delete('page') // новый фильтр — с первой страницы
    setParams(next, { replace: 'search' in patch })
  }

  const [searchInput, setSearchInput] = useState(search)
  const debouncedSearch = useDebounced(searchInput)
  useEffect(() => {
    if (debouncedSearch.trim() !== search) setFilter({ search: debouncedSearch.trim() })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- реагируем только на новый текст
  }, [debouncedSearch])

  const clients = useQuery({
    queryKey: ['clients', { search, source, page }],
    queryFn: () =>
      api<Paginated<Client>>(`/clients${toQuery({ search, source, page, limit: PAGE_SIZE })}`),
    placeholderData: keepPreviousData,
  })

  return (
    <>
      <h1 className="font-display text-2xl font-semibold tracking-tight">Клиенты</h1>

      <div className="mt-6 flex flex-wrap items-end gap-3">
        <label className="min-w-60 flex-1">
          <span className="sr-only">Поиск</span>
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Имя, компания, телефон, email или Telegram"
            className="w-full rounded-lg border border-line bg-white px-3 py-2"
          />
        </label>
        <label>
          <span className="sr-only">Откуда пришёл</span>
          <select
            value={source}
            onChange={(e) => setFilter({ source: e.target.value })}
            className="rounded-lg border border-line bg-white px-3 py-2"
          >
            <option value="">Все источники</option>
            {Object.entries(SOURCE_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-line bg-white">
        <table className="w-full min-w-[48rem] text-left text-[0.95rem]">
          <thead className="border-b border-line text-sm text-muted">
            <tr>
              <th className="px-4 py-3 font-normal">Клиент</th>
              <th className="px-4 py-3 font-normal">Контакты</th>
              <th className="px-4 py-3 font-normal">Откуда</th>
              <th className="px-4 py-3 text-right font-normal">Заказы</th>
              <th className="px-4 py-3 font-normal">Менеджер</th>
              <th className="px-4 py-3 font-normal">С нами с</th>
            </tr>
          </thead>
          <tbody className={clients.isPlaceholderData ? 'opacity-60 transition-opacity' : ''}>
            {clients.isLoading &&
              Array.from({ length: 6 }, (_, i) => (
                <tr key={i} className="border-b border-line last:border-0">
                  <td colSpan={6} className="px-4 py-4">
                    <div className="h-4 w-1/2 animate-pulse rounded bg-paper" />
                  </td>
                </tr>
              ))}
            {clients.data?.data.map((client) => (
              <tr key={client.id} className="border-b border-line last:border-0 hover:bg-paper/60">
                <td className="px-4 py-3">
                  <Link to={`/clients/${client.id}`} className="font-medium hover:text-accent">
                    {client.name}
                  </Link>
                  {client.company && <p className="text-sm text-muted">{client.company}</p>}
                </td>
                <td className="px-4 py-3 text-sm">
                  <p className="whitespace-nowrap tabular-nums">{client.phone ?? '—'}</p>
                  {client.telegram && <p className="text-muted">{client.telegram}</p>}
                </td>
                <td className="px-4 py-3 text-sm">{SOURCE_LABEL[client.source]}</td>
                <td className="px-4 py-3 text-right tabular-nums">{client._count?.orders ?? 0}</td>
                <td className="px-4 py-3 text-sm">{client.manager?.name ?? 'Не назначен'}</td>
                <td className="px-4 py-3 text-sm text-muted tabular-nums">
                  {formatDate(client.createdAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {clients.data?.meta.total === 0 && (
          <div className="px-6 py-12 text-center">
            <p className="font-medium">Никого не нашли</p>
            <p className="mt-1 text-sm text-muted">
              Проверьте написание или ищите по телефону и Telegram.
            </p>
          </div>
        )}
        {clients.error && (
          <p role="alert" className="px-6 py-12 text-center text-sm text-red-700">
            Не удалось загрузить клиентов: {clients.error.message}
          </p>
        )}
      </div>

      {clients.data && (
        <>
          <Pagination meta={clients.data.meta} onPage={(p) => setFilter({ page: String(p) })} />
          <p className="sr-only" aria-live="polite">
            Найдено {clients.data.meta.total}{' '}
            {plural(clients.data.meta.total, ['клиент', 'клиента', 'клиентов'])}
          </p>
        </>
      )}
    </>
  )
}
