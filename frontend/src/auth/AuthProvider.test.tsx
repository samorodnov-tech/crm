import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AuthProvider, useAuth } from './AuthProvider'

function Probe() {
  const { user, demoLogin, logout } = useAuth()
  return (
    <>
      <p>{user ? `Вошёл: ${user.name}` : 'Не вошёл'}</p>
      <button onClick={() => demoLogin('ADMIN')}>Демо</button>
      <button onClick={logout}>Выйти</button>
    </>
  )
}

describe('AuthProvider', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        Response.json({
          accessToken: 'token-123',
          user: { id: 1, email: 'admin@demo.crm', name: 'Админ Демо', role: 'ADMIN' },
        }),
      ),
    )
  })
  afterEach(() => vi.unstubAllGlobals())

  it('демо-вход сохраняет токен, выход стирает его и пользователя с экрана', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    client.setQueryData(['orders', {}], { data: [] }) // данные прошлого пользователя
    render(
      <QueryClientProvider client={client}>
        <AuthProvider>
          <Probe />
        </AuthProvider>
      </QueryClientProvider>,
    )

    await userEvent.click(screen.getByText('Демо'))
    expect(await screen.findByText('Вошёл: Админ Демо')).toBeInTheDocument()
    expect(localStorage.getItem('crm.token')).toBe('token-123')

    await userEvent.click(screen.getByText('Выйти'))
    expect(await screen.findByText('Не вошёл')).toBeInTheDocument()
    expect(localStorage.getItem('crm.token')).toBeNull()
    expect(client.getQueryData(['orders', {}])).toBeUndefined()
  })
})
