import type { QueryClient } from '@tanstack/react-query'

/** После любого изменения данных: всё, что могло устареть, перезапросится при следующем показе */
export const invalidateCrm = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({
    predicate: (q) => ['orders', 'stats', 'clients', 'client'].includes(q.queryKey[0] as string),
  })
