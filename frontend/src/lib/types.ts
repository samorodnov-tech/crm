// Типы ответов API. Совпадают с тем, что отдаёт бэкенд (см. backend/prisma/schema.prisma)

export type Role = 'ADMIN' | 'MANAGER'
export type OrderStatus = 'NEW' | 'NEGOTIATION' | 'IN_PROGRESS' | 'DONE' | 'CANCELLED'
export type ServiceType = 'SITE' | 'APP' | 'BOT' | 'AUTOMATION' | 'SUPPORT' | 'OTHER'

export interface User {
  id: number
  email: string
  name: string
  role: Role
}

export interface Order {
  id: number
  title: string
  description: string | null
  service: ServiceType
  status: OrderStatus
  budget: number | null
  deadline: string | null
  completedAt: string | null
  createdAt: string
  client: { id: number; name: string; company: string | null }
  manager: { id: number; name: string } | null
}

export interface Paginated<T> {
  data: T[]
  meta: { total: number; page: number; limit: number; totalPages: number }
}

export type ClientSource = 'TELEGRAM' | 'WEBSITE' | 'REFERRAL' | 'OTHER'

export interface Client {
  id: number
  name: string
  company: string | null
  email: string | null
  phone: string | null
  telegram: string | null
  source: ClientSource
  notes: string | null
  createdAt: string
  managerId: number | null
  manager: { id: number; name: string } | null
  _count?: { orders: number }
}

/** Карточка клиента: GET /clients/:id отдаёт клиента вместе с заказами */
export interface ClientDetails extends Client {
  orders: Omit<Order, 'client' | 'manager'>[]
}

export interface DashboardStats {
  totals: {
    clients: number
    orders: number
    activeOrders: number
    pipeline: number
    revenue: number
    averageCheck: number
    conversion: number
  }
  byStatus: { status: OrderStatus; count: number; budget: number }[]
  byService: { service: ServiceType; count: number; budget: number }[]
  bySource: { source: ClientSource; count: number }[]
  monthly: { month: string; orders: number; revenue: number }[]
  topManagers: { managerId: number | null; name: string; orders: number; revenue: number }[]
}

// Подписи для интерфейса
export const STATUS_LABEL: Record<OrderStatus, string> = {
  NEW: 'Новая заявка',
  NEGOTIATION: 'Обсуждаем',
  IN_PROGRESS: 'В работе',
  DONE: 'Сдан',
  CANCELLED: 'Отказ',
}

/** Порядок стадий в воронке. Отказ — не стадия, а выход из неё */
export const PIPELINE: OrderStatus[] = ['NEW', 'NEGOTIATION', 'IN_PROGRESS', 'DONE']
export const STATUSES: OrderStatus[] = [...PIPELINE, 'CANCELLED']

export const SERVICE_LABEL: Record<ServiceType, string> = {
  SITE: 'Сайт',
  APP: 'Приложение',
  BOT: 'Telegram-бот',
  AUTOMATION: 'Автоматизация',
  SUPPORT: 'Поддержка',
  OTHER: 'Другое',
}

export const SOURCE_LABEL: Record<ClientSource, string> = {
  TELEGRAM: 'Telegram-бот',
  WEBSITE: 'Сайт',
  REFERRAL: 'Рекомендация',
  OTHER: 'Другое',
}

export const ROLE_LABEL: Record<Role, string> = { ADMIN: 'Администратор', MANAGER: 'Менеджер' }
