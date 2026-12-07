import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import { wakeApi } from '../lib/api'
import type { Role } from '../lib/types'

const DEMO: { role: Role; title: string; hint: string }[] = [
  {
    role: 'ADMIN',
    title: 'Войти как администратор',
    hint: 'Все клиенты, все заказы и выручка команды',
  },
  { role: 'MANAGER', title: 'Войти как менеджер', hint: 'Только свои клиенты и заказы' },
]

export function LoginPage() {
  const { user, login, demoLogin, loginError, isLoggingIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const slow = useSlow(isLoggingIn)

  useEffect(() => {
    void wakeApi()
  }, [])

  // После входа возвращаем туда, откуда выкинуло на /login
  const from = (location.state as { from?: string } | null)?.from ?? '/dashboard'
  if (user) return <Navigate to={from} replace />

  const enter = (action: () => Promise<void>) => {
    action().then(
      () => navigate(from, { replace: true }),
      () => {}, // ошибку покажем из loginError
    )
  }

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    enter(() => login(email, password))
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <section className="flex flex-col justify-between gap-10 bg-ink px-6 py-8 text-white sm:px-12 lg:py-14">
        <p className="font-display text-sm font-semibold tracking-tight text-brand">
          WEB IN ACTION
        </p>
        <div className="max-w-md">
          <h1 className="font-display text-4xl leading-[1.1] font-semibold tracking-tight sm:text-5xl">
            CRM студии
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-white/75">
            Заявки из Telegram-бота, клиенты и проекты студии в одном месте: от первого сообщения до
            сданного сайта.
          </p>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-white/55">
          Это демо для портфолио. Клиенты и заказы вымышленные — меняйте и удаляйте что угодно,
          данные можно пересоздать.
        </p>
      </section>

      <section className="flex items-center px-6 py-10 sm:px-12">
        <div className="w-full max-w-sm">
          <h2 className="text-2xl font-semibold">Вход</h2>
          <p className="mt-2 text-muted">Демо-вход работает без пароля.</p>

          <div className="mt-7 grid gap-3">
            {DEMO.map((d) => (
              <button
                key={d.role}
                type="button"
                disabled={isLoggingIn}
                onClick={() => enter(() => demoLogin(d.role))}
                className="rounded-xl border border-line bg-white px-5 py-4 text-left transition-colors hover:border-accent hover:bg-accent-soft disabled:opacity-60"
              >
                <span className="block font-semibold">{d.title}</span>
                <span className="mt-0.5 block text-sm text-muted">{d.hint}</span>
              </button>
            ))}
          </div>

          <form onSubmit={onSubmit} className="mt-9 border-t border-line pt-7">
            <p className="text-sm text-muted">Или по email и паролю</p>
            <label className="mt-4 block">
              <span className="text-sm font-medium">Email</span>
              <input
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2.5"
              />
            </label>
            <label className="mt-4 block">
              <span className="text-sm font-medium">Пароль</span>
              <input
                type="password"
                required
                minLength={8}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2.5"
              />
            </label>

            {slow && (
              <p role="status" className="mt-4 text-sm text-muted">
                Сервер на бесплатном хостинге просыпается после простоя, это займёт до минуты…
              </p>
            )}

            {loginError && (
              <p role="alert" className="mt-4 text-sm text-red-700">
                {loginError.message}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoggingIn}
              className="mt-6 w-full rounded-lg bg-ink px-4 py-2.5 font-medium text-white transition-colors hover:bg-ink-soft disabled:opacity-60"
            >
              {isLoggingIn ? 'Входим…' : 'Войти'}
            </button>
          </form>
        </div>
      </section>
    </div>
  )
}

/** true, если вход длится дольше 3 секунд: пора объяснить, почему так долго */
function useSlow(pending: boolean) {
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    if (!pending) return
    const timer = setTimeout(() => setSlow(true), 3000)
    return () => {
      clearTimeout(timer)
      setSlow(false)
    }
  }, [pending])
  return slow
}
