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

export const ROLE_LABEL: Record<Role, string> = { ADMIN: 'Администратор', MANAGER: 'Менеджер' }
