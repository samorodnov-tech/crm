import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Pipeline } from './Pipeline'

const stats = [
  { status: 'NEW' as const, count: 7, budget: 497000 },
  { status: 'DONE' as const, count: 16, budget: 1109000 },
  { status: 'CANCELLED' as const, count: 12, budget: 587000 },
]

describe('Pipeline', () => {
  it('показывает все стадии с количеством, пустые — нулём', () => {
    render(<Pipeline stats={stats} selected={[]} onToggle={() => {}} />)
    expect(screen.getByRole('button', { name: /Новая заявка\s*7/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Обсуждаем\s*0/ })).toBeInTheDocument()
    expect(screen.getByText(/В воронке 23 заказа, отказов 12/)).toBeInTheDocument()
  })

  it('клик по стадии включает фильтр, выбранная стадия отмечена', async () => {
    const onToggle = vi.fn()
    render(<Pipeline stats={stats} selected={['DONE']} onToggle={onToggle} />)
    await userEvent.click(screen.getByRole('button', { name: /Новая заявка/ }))
    expect(onToggle).toHaveBeenCalledWith('NEW')
    expect(screen.getByRole('button', { name: /Сдан/ })).toHaveAttribute('aria-pressed', 'true')
  })
})
