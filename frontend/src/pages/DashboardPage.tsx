import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import { BarList } from '../components/BarList'
import { MonthlyChart } from '../components/MonthlyChart'
import { api } from '../lib/api'
import { formatCompact, formatMoney, formatMoneyCompact, plural } from '../lib/format'
import { SERVICE_LABEL, SOURCE_LABEL, type DashboardStats } from '../lib/types'

const count = new Intl.NumberFormat('ru-RU')

export function DashboardPage() {
  const { user } = useAuth()
  const stats = useQuery({
    queryKey: ['stats'],
    queryFn: () => api<DashboardStats>('/stats/dashboard'),
  })

  if (stats.isLoading) return <p className="text-muted">Считаем цифры…</p>
  if (stats.error || !stats.data) {
    return (
      <p role="alert" className="text-red-700">
        Не удалось загрузить сводку: {stats.error?.message}
      </p>
    )
  }

  const { totals, monthly, byService, bySource, topManagers } = stats.data
  const isAdmin = user?.role === 'ADMIN'
  const closed = stats.data.byStatus
    .filter((s) => s.status === 'DONE' || s.status === 'CANCELLED')
    .reduce((sum, s) => sum + s.count, 0)

  return (
    <>
      <h1 className="font-display text-2xl font-semibold tracking-tight">Сводка</h1>
      <p className="mt-1 text-muted">
        {isAdmin ? 'Вся студия' : 'Ваши клиенты и заказы'}: {totals.clients}{' '}
        {plural(totals.clients, ['клиент', 'клиента', 'клиентов'])}, {totals.orders}{' '}
        {plural(totals.orders, ['заказ', 'заказа', 'заказов'])}
      </p>

      {/* Ключевые цифры одной полосой: это не четыре карточки, а одна строка показателей */}
      <dl className="mt-6 grid overflow-hidden rounded-xl border border-line bg-white sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Выручка" value={formatMoney(totals.revenue)} note="сумма сданных заказов" />
        <Kpi
          label="В работе"
          value={formatMoney(totals.pipeline)}
          note={
            <Link to="/orders?status=NEW,NEGOTIATION,IN_PROGRESS" className="hover:text-accent">
              {totals.activeOrders} {plural(totals.activeOrders, ['заказ', 'заказа', 'заказов'])}{' '}
              ещё не сданы
            </Link>
          }
        />
        <Kpi
          label="Средний чек"
          value={formatMoney(totals.averageCheck)}
          note="по сданным заказам"
        />
        <Kpi
          label="Конверсия"
          value={`${totals.conversion}%`}
          note={`закрытых заказов сданы, а не отменены (из ${closed})`}
        />
      </dl>

      <div className="mt-6 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <section className="rounded-xl border border-line bg-white p-5">
          <h2 className="font-semibold">Выручка по месяцам, ₽</h2>
          <p className="text-sm text-muted">Сданные заказы по дате сдачи, последние полгода</p>
          <div className="mt-4">
            <MonthlyChart
              title="Выручка"
              data={monthly.map((m) => ({ month: m.month, value: m.revenue }))}
              color="var(--color-accent)"
              format={formatMoney}
              formatAxis={formatCompact}
            />
          </div>
        </section>

        <section className="rounded-xl border border-line bg-white p-5">
          <h2 className="font-semibold">Новые заказы</h2>
          <p className="text-sm text-muted">Сколько заявок пришло за месяц</p>
          <div className="mt-4">
            <MonthlyChart
              title="Новые заказы"
              data={monthly.map((m) => ({ month: m.month, value: m.orders }))}
              color="var(--color-ink)"
              format={(v) => `${v} ${plural(v, ['заказ', 'заказа', 'заказов'])}`}
              formatAxis={(v) => count.format(v)}
            />
          </div>
        </section>
      </div>

      <div className={`mt-6 grid gap-6 ${isAdmin ? 'lg:grid-cols-3' : 'lg:grid-cols-2'}`}>
        <section className="rounded-xl border border-line bg-white p-5">
          <h2 className="font-semibold">Что заказывают</h2>
          <p className="text-sm text-muted">Число заказов по услугам</p>
          <div className="mt-5">
            <BarList
              caption="Заказы по услугам"
              format={(v) => count.format(v)}
              items={byService.map((s) => ({
                key: s.service,
                label: SERVICE_LABEL[s.service],
                value: s.count,
              }))}
            />
          </div>
        </section>

        <section className="rounded-xl border border-line bg-white p-5">
          <h2 className="font-semibold">Откуда приходят клиенты</h2>
          <p className="text-sm text-muted">Число клиентов по источнику</p>
          <div className="mt-5">
            <BarList
              caption="Клиенты по источникам"
              format={(v) => count.format(v)}
              items={bySource.map((s) => ({
                key: s.source,
                label: SOURCE_LABEL[s.source],
                value: s.count,
              }))}
            />
          </div>
        </section>

        {isAdmin && (
          <section className="rounded-xl border border-line bg-white p-5">
            <h2 className="font-semibold">Менеджеры</h2>
            <p className="text-sm text-muted">Выручка по сданным заказам</p>
            <div className="mt-5">
              <BarList
                caption="Выручка по менеджерам"
                format={formatMoneyCompact}
                items={topManagers.map((m) => ({
                  key: String(m.managerId),
                  label: m.name,
                  value: m.revenue,
                  hint: `за ${m.orders} ${plural(m.orders, ['заказ', 'заказа', 'заказов'])}`,
                }))}
              />
            </div>
          </section>
        )}
      </div>
    </>
  )
}

function Kpi({ label, value, note }: { label: string; value: string; note: React.ReactNode }) {
  return (
    <div className="border-line p-5 not-last:border-b sm:not-last:border-r xl:not-last:border-b-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">{value}</dd>
      <dd className="mt-1 text-sm text-muted">{note}</dd>
    </div>
  )
}
