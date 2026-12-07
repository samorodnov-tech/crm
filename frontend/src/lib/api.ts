// Тонкая обёртка над fetch: адрес API, токен в заголовке, понятные ошибки

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'
const TOKEN_KEY = 'crm.token'

/**
 * Будим API заранее: бесплатный сервер на Render засыпает без запросов
 * и просыпается до минуты. Пока человек читает страницу входа, он успеет проснуться
 */
export const wakeApi = () =>
  fetch(`${API_URL}/health`).then(
    () => undefined,
    () => undefined,
  )

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

/**
 * Токен храним в localStorage: просто и переживает перезагрузку страницы.
 * Минус — его может прочитать чужой скрипт на странице (XSS); в продакшене надёжнее httpOnly-cookie.
 */
export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

// Что делать, если сервер ответил 401 (токен истёк) — задаёт AuthProvider
let onUnauthorized: (() => void) | undefined
export const setUnauthorizedHandler = (handler: () => void) => {
  onUnauthorized = handler
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = tokenStore.get()
  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...init.headers,
      },
    })
  } catch {
    throw new ApiError(0, 'Сервер не отвечает. Проверьте, что бэкенд запущен')
  }

  if (response.status === 401 && token) onUnauthorized?.()

  if (!response.ok) {
    const body = await response.json().catch(() => null)
    // Nest отдаёт message строкой или массивом ошибок валидации
    const message = Array.isArray(body?.message) ? body.message.join('; ') : body?.message
    throw new ApiError(response.status, message ?? `Ошибка ${response.status}`)
  }

  return response.status === 204 ? (undefined as T) : response.json()
}

/** { status: ['NEW','DONE'], page: 2, search: '' } → «?status=NEW,DONE&page=2» (пустое пропускаем) */
export function toQuery(params: Record<string, string | number | string[] | undefined>) {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '' || (Array.isArray(value) && !value.length)) continue
    query.set(key, Array.isArray(value) ? value.join(',') : String(value))
  }
  const s = query.toString()
  return s ? `?${s}` : ''
}
