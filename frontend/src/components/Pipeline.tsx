import { formatMoneyCompact, plural } from '../lib/format'
import { PIPELINE, STATUS_LABEL, type DashboardStats, type OrderStatus } from '../lib/types'
import { STATUS_DOT } from '../lib/status'

interface Props {
  stats: DashboardStats['byStatus']
  selected: OrderStatus[]
  onToggle: (status: OrderStatus) => void
}

/**
 * Воронка: стадии идут слева направо, ширина стадии — доля заказов в ней.
 * Это и сводка, и фильтр: клик по стадии оставляет в таблице только её заказы.
 */
export function Pipeline({ stats, selected, onToggle }: Props) {
  const byStatus = new Map(stats.map((s) => [s.status, s]))
  const total = PIPELINE.reduce((sum, s) => sum + (byStatus.get(s)?.count ?? 0), 0)
  const cancelled = byStatus.get('CANCELLED')

  const stage = (status: OrderStatus, grow: number) => {
    const s = byStatus.get(status)
    const count = s?.count ?? 0
    const isOn = selected.includes(status)
    const isDimmed = selected.length > 0 && !isOn
    return (
      <button
        key={status}
        type="button"
        aria-pressed={isOn}
        onClick={() => onToggle(status)}
        style={{ flexGrow: grow }}
        className={`group min-w-[8.5rem] basis-0 rounded-lg border px-4 py-3 text-left transition-colors ${
          isOn ? 'border-ink bg-white' : 'border-line bg-white/60 hover:bg-white'
        } ${isDimmed ? 'opacity-55' : ''}`}
      >
        <span className="flex items-center gap-2 text-sm text-muted">
          <span aria-hidden className={`size-2 rounded-full ${STATUS_DOT[status]}`} />
          {STATUS_LABEL[status]}
        </span>
        <span className="mt-1 block text-2xl font-semibold tabular-nums">{count}</span>
        <span className="block text-sm text-muted tabular-nums">
          {s?.budget ? formatMoneyCompact(s.budget) : 'без бюджета'}
        </span>
      </button>
    )
  }

  return (
    <section aria-label="Воронка заказов" className="mt-6">
      <div className="flex gap-2 overflow-x-auto pb-1">
        {/* Минимальная ширина у пустой стадии, чтобы её можно было нажать */}
        {PIPELINE.map((status) =>
          stage(status, Math.max(byStatus.get(status)?.count ?? 0, total / 12)),
        )}
        <div aria-hidden className="mx-1 w-px shrink-0 bg-line" />
        {stage('CANCELLED', 0)}
      </div>
      <p className="mt-2 text-sm text-muted">
        В воронке {total} {plural(total, ['заказ', 'заказа', 'заказов'])}
        {cancelled ? `, отказов ${cancelled.count}` : ''}. Нажмите на стадию, чтобы отфильтровать.
      </p>
    </section>
  )
}
