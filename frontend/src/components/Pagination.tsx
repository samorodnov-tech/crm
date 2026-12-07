import { pageWindow } from '../lib/pagination'
import type { Paginated } from '../lib/types'

interface Props {
  meta: Paginated<unknown>['meta']
  onPage: (page: number) => void
}

export function Pagination({ meta, onPage }: Props) {
  const { page, limit, total, totalPages } = meta
  if (total === 0) return null
  const from = (page - 1) * limit + 1
  const to = Math.min(page * limit, total)

  const button = 'min-w-9 rounded-md px-2.5 py-1.5 text-sm tabular-nums disabled:opacity-40'

  return (
    <nav aria-label="Страницы" className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-muted tabular-nums">
        {from}–{to} из {total}
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          className={`${button} hover:bg-white`}
          disabled={page === 1}
          onClick={() => onPage(page - 1)}
        >
          Назад
        </button>
        {pageWindow(page, totalPages).map((p, i) =>
          p === '…' ? (
            <span key={`gap-${i}`} className="px-1 text-muted">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              aria-current={p === page ? 'page' : undefined}
              onClick={() => onPage(p)}
              className={`${button} ${p === page ? 'bg-ink text-white' : 'hover:bg-white'}`}
            >
              {p}
            </button>
          ),
        )}
        <button
          type="button"
          className={`${button} hover:bg-white`}
          disabled={page === totalPages}
          onClick={() => onPage(page + 1)}
        >
          Вперёд
        </button>
      </div>
    </nav>
  )
}
