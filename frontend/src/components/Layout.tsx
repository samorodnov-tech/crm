import { NavLink, Outlet } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import { ROLE_LABEL } from '../lib/types'

const NAV = [
  { to: '/dashboard', label: 'Сводка' },
  { to: '/orders', label: 'Заказы' },
  { to: '/clients', label: 'Клиенты' },
]

/** Каркас рабочих страниц: тёмная панель студии слева, рабочая область справа */
export function Layout() {
  const { user, logout } = useAuth()

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[15rem_1fr]">
      <aside className="flex flex-wrap items-center gap-x-6 gap-y-3 bg-ink px-5 py-4 text-white md:sticky md:top-0 md:h-dvh md:flex-col md:flex-nowrap md:items-stretch md:py-7">
        <p className="font-display text-[0.95rem] leading-tight font-semibold tracking-tight">
          WEB IN ACTION
          <span className="block font-sans text-sm font-normal text-brand">CRM студии</span>
        </p>

        <nav className="order-last flex w-full gap-1 md:order-none md:mt-6 md:w-auto md:flex-col">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-[0.95rem] transition-colors ${
                  isActive
                    ? 'bg-white/10 text-white'
                    : 'text-white/70 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {user && (
          <div className="ml-auto text-right text-sm md:mt-auto md:ml-0 md:text-left">
            <p className="font-medium">{user.name}</p>
            <p className="text-white/60">{ROLE_LABEL[user.role]}</p>
            <button
              type="button"
              onClick={logout}
              className="mt-2 text-brand underline-offset-4 hover:underline"
            >
              Выйти
            </button>
          </div>
        )}
      </aside>

      <main className="min-w-0 px-4 py-6 md:px-10 md:py-9">
        <Outlet />
      </main>
    </div>
  )
}
