import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { AuthProvider } from '../auth/AuthProvider'
import { LoginPage } from './LoginPage'

describe('LoginPage', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.useFakeTimers({ shouldAdvanceTime: true })
    // /health отвечает сразу, а демо-вход висит: сервер «просыпается»
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) =>
        url.endsWith('/health')
          ? Promise.resolve(Response.json({ ok: true }))
          : new Promise(() => {}),
      ),
    )
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('будит API при открытии и объясняет долгий вход', async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <AuthProvider>
          <MemoryRouter>
            <LoginPage />
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>,
    )
    expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/\/health$/))

    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    await user.click(screen.getByText('Войти как менеджер'))
    expect(screen.queryByRole('status')).toBeNull()

    act(() => vi.advanceTimersByTime(3000))
    expect(screen.getByRole('status')).toHaveTextContent('просыпается')
  })
})
