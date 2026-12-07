interface Item {
  key: string
  label: string
  value: number
  hint?: string
}

interface Props {
  items: Item[]
  format: (value: number) => string
  caption: string
}

/**
 * Горизонтальные полосы на HTML, без библиотеки графиков: одна серия, отсортирована по убыванию,
 * значение подписано у конца полосы. Для экранных чтецов та же информация — списком.
 */
export function BarList({ items, format, caption }: Props) {
  const max = Math.max(...items.map((i) => i.value), 1)
  return (
    <ul aria-label={caption} className="grid gap-3">
      {items.map((item) => (
        <li key={item.key}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span>{item.label}</span>
            <span className="text-muted tabular-nums">
              {format(item.value)}
              {item.hint && <span className="ml-1">{item.hint}</span>}
            </span>
          </div>
          <div className="mt-1 h-2.5 rounded-r bg-paper">
            <div
              className="h-full rounded-r bg-accent"
              style={{ width: `${Math.max((item.value / max) * 100, item.value ? 2 : 0)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}
