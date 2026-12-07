import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from 'react'
import { api, setUnauthorizedHandler, tokenStore } from '../lib/api'
import type { Role, User } from '../lib/types'

interface LoginResponse {
  accessToken: string
  user: User
}

interface AuthContextValue {
  user: User | null
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  demoLogin: (role: Role) => Promise<void>
  logout: () => void
  loginError: Error | null
  isLoggingIn: boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()

  // Кто вошёл: спрашиваем сервер, если есть токен. Ответ кэширует TanStack Query
  const me = useQuery({
    queryKey: ['me'],
    queryFn: () => api<User>('/auth/me'),
    enabled: Boolean(tokenStore.get()),
    retry: false,
    staleTime: Infinity,
  })

  const logout = useCallback(() => {
    tokenStore.clear()
    queryClient.setQueryData(['me'], null)
    // Заказы и статистику прошлого пользователя удаляем, чтобы следующий их не увидел.
    // Запись 'me' не удаляем целиком: на неё подписан этот провайдер, и он бы перестал видеть выход
    queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'me' })
  }, [queryClient])

  // Сервер ответил 401 — токен истёк: выходим
  useEffect(() => setUnauthorizedHandler(logout), [logout])

  const loginMutation = useMutation({
    mutationFn: (request: { path: string; body: object }) =>
      api<LoginResponse>(request.path, { method: 'POST', body: JSON.stringify(request.body) }),
    onSuccess: ({ accessToken, user }) => {
      tokenStore.set(accessToken)
      queryClient.setQueryData(['me'], user)
    },
  })

  const value = useMemo<AuthContextValue>(
    () => ({
      user: me.data ?? null,
      isLoading: me.isLoading,
      login: async (email, password) => {
        await loginMutation.mutateAsync({ path: '/auth/login', body: { email, password } })
      },
      demoLogin: async (role) => {
        await loginMutation.mutateAsync({ path: '/auth/demo', body: { role } })
      },
      logout,
      loginError: loginMutation.error,
      isLoggingIn: loginMutation.isPending,
    }),
    [me.data, me.isLoading, loginMutation, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react/only-export-components -- хук живёт рядом со своим провайдером
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth нужно вызывать внутри <AuthProvider>')
  return context
}
