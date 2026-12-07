import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import { controlClass, Field } from '../components/Field'
import { StatusSelect } from '../components/StatusSelect'
import { api } from '../lib/api'
import { formatDate, formatMoney, plural } from '../lib/format'
import { invalidateCrm } from '../lib/invalidate'
import {
  SERVICE_LABEL,
  SOURCE_LABEL,
  type ClientDetails,
  type ClientSource,
  type OrderStatus,
  type ServiceType,
  type User,
} from '../lib/types'

export function ClientPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [isEditing, setIsEditing] = useState(false)
  const [isAddingOrder, setIsAddingOrder] = useState(false)

  const client = useQuery({
    queryKey: ['client', id],
    queryFn: () => api<ClientDetails>(`/clients/${id}`),
  })

  const changeStatus = useMutation({
    mutationFn: ({ orderId, status }: { orderId: number; status: OrderStatus }) =>
      api(`/orders/${orderId}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    onSuccess: () => invalidateCrm(queryClient),
  })

  const remove = useMutation({
    mutationFn: () => api(`/clients/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await invalidateCrm(queryClient)
      navigate('/clients', { replace: true })
    },
  })

  if (client.isLoading) return <p className="text-muted">Загружаем клиента…</p>
  if (client.error || !client.data) {
    return (
      <div>
        <p className="font-medium">Клиент не найден</p>
        <p className="mt-1 text-sm text-muted">
          Возможно, его удалили или он закреплён за другим менеджером.
        </p>
        <Link to="/clients" className="mt-4 inline-block text-sm text-accent hover:underline">
          К списку клиентов
        </Link>
      </div>
    )
  }

  const c = client.data
  const done = c.orders.filter((o) => o.status === 'DONE')
  const paid = done.reduce((sum, o) => sum + (o.budget ?? 0), 0)

  const confirmRemove = () => {
    const orders = `${c.orders.length} ${plural(c.orders.length, ['заказ', 'заказа', 'заказов'])}`
    if (window.confirm(`Удалить клиента «${c.name}» и ${orders}? Это нельзя отменить.`)) {
      remove.mutate()
    }
  }

  return (
    <>
      <Link to="/clients" className="text-sm text-muted hover:text-ink">
        Все клиенты
      </Link>

      <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">{c.name}</h1>
          {c.company && <p className="mt-1 text-muted">{c.company}</p>}
        </div>
        {!isEditing && (
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="rounded-lg border border-line bg-white px-4 py-2 text-sm hover:border-ink"
          >
            Изменить данные
          </button>
        )}
      </div>

      {isEditing ? (
        <ClientForm
          client={c}
          canAssign={user?.role === 'ADMIN'}
          onClose={() => setIsEditing(false)}
        />
      ) : (
        <dl className="mt-6 grid gap-x-10 gap-y-4 rounded-xl border border-line bg-white p-5 sm:grid-cols-2 lg:grid-cols-3">
          <Info label="Телефон" value={c.phone} />
          <Info label="Email" value={c.email} />
          <Info
            label="Telegram"
            value={
              c.telegram && (
                <a
                  href={`https://t.me/${c.telegram.replace('@', '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-accent hover:underline"
                >
                  {c.telegram}
                </a>
              )
            }
          />
          <Info label="Откуда пришёл" value={SOURCE_LABEL[c.source]} />
          <Info label="Менеджер" value={c.manager?.name ?? 'Не назначен'} />
          <Info label="Клиент с" value={formatDate(c.createdAt)} />
          {c.notes && (
            <div className="sm:col-span-2 lg:col-span-3">
              <dt className="text-sm text-muted">Заметки</dt>
              <dd className="mt-0.5 whitespace-pre-line">{c.notes}</dd>
            </div>
          )}
        </dl>
      )}

      <section className="mt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-lg font-semibold">
            Заказы
            {c.orders.length > 0 && (
              <span className="font-normal text-muted">
                , сдано {done.length} на {formatMoney(paid)}
              </span>
            )}
          </h2>
          {!isAddingOrder && (
            <button
              type="button"
              onClick={() => setIsAddingOrder(true)}
              className="rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink-soft"
            >
              Добавить заказ
            </button>
          )}
        </div>

        {isAddingOrder && <OrderForm clientId={c.id} onClose={() => setIsAddingOrder(false)} />}

        {changeStatus.error && (
          <p role="alert" className="mt-3 text-sm text-red-700">
            Статус не изменён: {changeStatus.error.message}
          </p>
        )}

        {c.orders.length === 0 && !isAddingOrder ? (
          <p className="mt-4 rounded-xl border border-dashed border-line px-5 py-8 text-center text-muted">
            У клиента пока нет заказов. Добавьте первый, когда он оставит заявку.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-line rounded-xl border border-line bg-white">
            {c.orders.map((order) => (
              <li key={order.id} className="flex flex-wrap items-center gap-x-6 gap-y-1 px-4 py-3">
                <div className="min-w-48 flex-1">
                  <p className="font-medium">{order.title}</p>
                  <p className="text-sm text-muted">
                    {SERVICE_LABEL[order.service]}, создан {formatDate(order.createdAt)}
                    {order.deadline && `, дедлайн ${formatDate(order.deadline)}`}
                  </p>
                </div>
                <StatusSelect
                  label={`Статус заказа «${order.title}»`}
                  value={order.status}
                  disabled={changeStatus.isPending}
                  onChange={(status) => changeStatus.mutate({ orderId: order.id, status })}
                />
                <p className="w-28 text-right tabular-nums">{formatMoney(order.budget)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {user?.role === 'ADMIN' && (
        <section className="mt-12 border-t border-line pt-6">
          <button
            type="button"
            onClick={confirmRemove}
            disabled={remove.isPending}
            className="text-sm text-red-700 hover:underline disabled:opacity-60"
          >
            Удалить клиента
          </button>
          {remove.error && (
            <p role="alert" className="mt-2 text-sm text-red-700">
              {remove.error.message}
            </p>
          )}
        </section>
      )}
    </>
  )
}

function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-0.5">{value || '—'}</dd>
    </div>
  )
}

/** Пустую строку отправляем как null: так поле в базе очищается, а валидатор email не спотыкается */
const orNull = (value: FormDataEntryValue | null) => (value ? String(value).trim() || null : null)

function ClientForm({
  client,
  canAssign,
  onClose,
}: {
  client: ClientDetails
  canAssign: boolean
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const users = useQuery({
    queryKey: ['users'],
    queryFn: () => api<User[]>('/users'),
    enabled: canAssign,
  })

  const save = useMutation({
    mutationFn: (body: object) =>
      api(`/clients/${client.id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    onSuccess: async () => {
      await invalidateCrm(queryClient)
      onClose()
    },
  })

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    save.mutate({
      name: String(form.get('name')).trim(),
      company: orNull(form.get('company')),
      phone: orNull(form.get('phone')),
      email: orNull(form.get('email')),
      telegram: orNull(form.get('telegram')),
      source: form.get('source') as ClientSource,
      notes: orNull(form.get('notes')),
      ...(canAssign && { managerId: form.get('managerId') ? Number(form.get('managerId')) : null }),
    })
  }

  return (
    <form
      onSubmit={onSubmit}
      className="mt-6 grid gap-4 rounded-xl border border-ink bg-white p-5 sm:grid-cols-2"
    >
      <Field label="Имя" name="name" required maxLength={100} defaultValue={client.name} />
      <Field label="Компания" name="company" maxLength={100} defaultValue={client.company ?? ''} />
      <Field label="Телефон" name="phone" type="tel" defaultValue={client.phone ?? ''} />
      <Field label="Email" name="email" type="email" defaultValue={client.email ?? ''} />
      <Field
        label="Telegram"
        name="telegram"
        placeholder="@username"
        defaultValue={client.telegram ?? ''}
      />
      <Field label="Откуда пришёл">
        <select name="source" defaultValue={client.source} className={controlClass}>
          {Object.entries(SOURCE_LABEL).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </Field>
      {canAssign && (
        <Field label="Менеджер">
          {/* key: когда список сотрудников загрузится, select пересоздаётся
              и defaultValue выбирает текущего менеджера. Без этого он выбирал бы «Не назначен» */}
          <select
            key={users.data ? 'loaded' : 'loading'}
            name="managerId"
            defaultValue={client.managerId ?? ''}
            disabled={!users.data}
            className={controlClass}
          >
            <option value="">Не назначен</option>
            {users.data?.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </Field>
      )}
      <Field label="Заметки" className="sm:col-span-2">
        <textarea
          name="notes"
          rows={3}
          maxLength={2000}
          defaultValue={client.notes ?? ''}
          className={controlClass}
        />
      </Field>

      {save.error && (
        <p role="alert" className="text-sm text-red-700 sm:col-span-2">
          Не сохранилось: {save.error.message}
        </p>
      )}
      <div className="flex gap-3 sm:col-span-2">
        <button
          type="submit"
          disabled={save.isPending || (canAssign && !users.data)}
          className="rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink-soft disabled:opacity-60"
        >
          {save.isPending ? 'Сохраняем…' : 'Сохранить'}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="px-3 py-2 text-sm text-muted hover:text-ink"
        >
          Отмена
        </button>
      </div>
    </form>
  )
}

function OrderForm({ clientId, onClose }: { clientId: number; onClose: () => void }) {
  const queryClient = useQueryClient()
  const create = useMutation({
    mutationFn: (body: object) => api('/orders', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: async () => {
      await invalidateCrm(queryClient)
      onClose()
    },
  })

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const budget = form.get('budget')
    const deadline = form.get('deadline')
    create.mutate({
      clientId,
      title: String(form.get('title')).trim(),
      service: form.get('service') as ServiceType,
      ...(budget && { budget: Number(budget) }),
      ...(deadline && { deadline: String(deadline) }),
    })
  }

  return (
    <form
      onSubmit={onSubmit}
      className="mt-4 grid gap-4 rounded-xl border border-ink bg-white p-5 sm:grid-cols-2 lg:grid-cols-4"
    >
      <Field label="Что делаем" name="title" required maxLength={150} className="sm:col-span-2" />
      <Field label="Услуга">
        <select name="service" required defaultValue="SITE" className={controlClass}>
          {Object.entries(SERVICE_LABEL).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </Field>
      <Field
        label="Бюджет, ₽"
        name="budget"
        type="number"
        min={0}
        step={1000}
        inputMode="numeric"
      />
      <Field label="Дедлайн" name="deadline" type="date" />

      {create.error && (
        <p role="alert" className="text-sm text-red-700 sm:col-span-2 lg:col-span-4">
          Заказ не создан: {create.error.message}
        </p>
      )}
      <div className="flex items-end gap-3 sm:col-span-2 lg:col-span-3">
        <button
          type="submit"
          disabled={create.isPending}
          className="rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink-soft disabled:opacity-60"
        >
          {create.isPending ? 'Создаём…' : 'Создать заказ'}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="px-3 py-2 text-sm text-muted hover:text-ink"
        >
          Отмена
        </button>
      </div>
    </form>
  )
}
