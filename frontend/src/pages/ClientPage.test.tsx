import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { AuthProvider } from '../auth/AuthProvider'
import { ClientPage } from './ClientPage'

const client = {
  id: 7,
  name: 'Ксения Смирнова',
  company: 'Кофейня «Зерно»',
  email: 'k@example.com',
  phone: null,
  telegram: '@ksenia',
  source: 'TELEGRAM',
  notes: null,
  createdAt: '2026-11-24T10:00:00Z',
  managerId: 5,
  manager: { id: 5, name: 'Анна Менеджер' },
  orders: [],
}
const admin = { id: 1, email: 'admin@demo.crm', name: 'Админ Демо', role: 'ADMIN' }
const users = [admin, { id: 5, email: 'anna@demo.crm', name: 'Анна Менеджер', role: 'MANAGER' }]

describe('ClientPage', () => {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (url.endsWith('/auth/me')) return Response.json(admin)
    if (url.endsWith('/users')) {
      await new Promise((r) => setTimeout(r, 50)) // список сотрудников приходит позже формы
      return Response.json(users)
    }
    if (init?.method === 'PATCH')
      return Response.json({ ...client, ...JSON.parse(String(init.body)) })
    return Response.json(client)
  })

  beforeEach(() => {
    localStorage.setItem('crm.token', 'token')
    vi.stubGlobal('fetch', fetchMock)
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  it('при сохранении не сбрасывает менеджера, пока грузится список сотрудников', async () => {
    render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <MemoryRouter initialEntries={['/clients/7']}>
          <AuthProvider>
            <Routes>
              <Route path="/clients/:id" element={<ClientPage />} />
            </Routes>
          </AuthProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    )

    await userEvent.click(await screen.findByRole('button', { name: 'Изменить данные' }))
    const save = screen.getByRole('button', { name: 'Сохранить' })
    expect(save).toBeDisabled() // пока сотрудники не загрузились, сохранить нельзя

    await waitFor(() => expect(save).toBeEnabled())
    expect(screen.getByRole('combobox', { name: 'Менеджер' })).toHaveValue('5')
    await userEvent.click(save)

    const patch = fetchMock.mock.calls.find(([, init]) => init?.method === 'PATCH')
    expect(JSON.parse(String(patch?.[1]?.body))).toMatchObject({
      managerId: 5,
      email: 'k@example.com',
    })
  })
})
