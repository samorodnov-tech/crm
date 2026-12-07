import type { OrderStatus } from './types'

/** Цвет стадии: точка слева от названия. Цвет не единственный признак — рядом всегда текст */
export const STATUS_DOT: Record<OrderStatus, string> = {
  NEW: 'bg-st-new',
  NEGOTIATION: 'bg-st-negotiation',
  IN_PROGRESS: 'bg-st-progress',
  DONE: 'bg-st-done',
  CANCELLED: 'bg-st-cancelled',
}
