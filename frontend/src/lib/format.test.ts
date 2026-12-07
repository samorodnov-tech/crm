import { formatDate, formatMoney, plural } from './format'
import { pageWindow } from './pagination'
import { toQuery } from './api'

describe('форматирование', () => {
  it('деньги в рублях с пробелами между разрядами', () => {
    expect(formatMoney(45000).replace(/\s/g, ' ')).toBe('45 000 ₽')
    expect(formatMoney(null)).toBe('—')
  })

  it('дата без года, если год текущий', () => {
    const now = new Date('2026-12-07')
    expect(formatDate('2026-11-12T10:00:00Z', now)).not.toMatch(/2026/)
    expect(formatDate('2025-03-03T10:00:00Z', now)).toMatch(/2025/)
    expect(formatDate(null)).toBe('—')
  })

  it.each([
    [1, 'заказ'],
    [3, 'заказа'],
    [5, 'заказов'],
    [11, 'заказов'],
    [21, 'заказ'],
    [114, 'заказов'],
  ])('plural(%i) → %s', (n, word) => {
    expect(plural(n, ['заказ', 'заказа', 'заказов'])).toBe(word)
  })
})

describe('pageWindow', () => {
  it('мало страниц — показывает все', () => {
    expect(pageWindow(2, 4)).toEqual([1, 2, 3, 4])
  })
  it('много страниц — многоточия вокруг текущей', () => {
    expect(pageWindow(6, 20)).toEqual([1, '…', 5, 6, 7, '…', 20])
  })
})

describe('toQuery', () => {
  it('пропускает пустые значения и склеивает массивы', () => {
    expect(toQuery({ status: ['NEW', 'DONE'], search: '', service: undefined, page: 2 })).toBe(
      '?status=NEW%2CDONE&page=2',
    )
    expect(toQuery({ search: '' })).toBe('')
  })
})
