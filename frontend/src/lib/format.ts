const money = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  maximumFractionDigits: 0,
})
const compact = new Intl.NumberFormat('ru-RU', { notation: 'compact', maximumFractionDigits: 1 })
const date = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' })
const dateWithYear = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

/** 45000 → «45 000 ₽», пусто → «—» */
export const formatMoney = (value: number | null) => (value === null ? '—' : money.format(value))

/** 1681000 → «1,7 млн ₽» */
export const formatMoneyCompact = (value: number) => `${compact.format(value)} ₽`

/** Дата без года, если она в текущем году: «12 нояб.» / «3 мар. 2025 г.» */
export function formatDate(iso: string | null, now = new Date()) {
  if (!iso) return '—'
  const d = new Date(iso)
  return (d.getFullYear() === now.getFullYear() ? date : dateWithYear).format(d)
}

/** Склонение: plural(5, ['заказ', 'заказа', 'заказов']) → «заказов» */
export function plural(n: number, [one, few, many]: [string, string, string]) {
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 === 1 && mod100 !== 11) return one
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few
  return many
}
