import { STATUS_DOT } from '../lib/status'
import { STATUS_LABEL, STATUSES, type OrderStatus } from '../lib/types'

interface Props {
  value: OrderStatus
  onChange: (status: OrderStatus) => void
  disabled?: boolean
  label: string
}

/** Статус прямо в строке таблицы: заказ двигается по воронке без открытия карточки */
export function StatusSelect({ value, onChange, disabled, label }: Props) {
  return (
    <span className="relative inline-flex items-center">
      <span
        aria-hidden
        className={`pointer-events-none absolute left-2.5 size-2 rounded-full ${STATUS_DOT[value]}`}
      />
      <select
        aria-label={label}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value as OrderStatus)}
        className="cursor-pointer appearance-none rounded-md border border-transparent bg-transparent py-1 pr-2 pl-6 text-sm hover:border-line disabled:cursor-wait"
      >
        {STATUSES.map((s) => (
          <option key={s} value={s}>
            {STATUS_LABEL[s]}
          </option>
        ))}
      </select>
    </span>
  )
}
