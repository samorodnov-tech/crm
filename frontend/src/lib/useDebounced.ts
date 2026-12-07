import { useEffect, useState } from 'react'

/** Значение, которое обновляется только после паузы: не шлём запрос на каждую букву поиска */
export function useDebounced<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}
