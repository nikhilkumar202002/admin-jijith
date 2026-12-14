import { useQuery } from "@tanstack/react-query"

import { api } from "@/api"
import { queryKeys } from "@/api/query-keys"

export function useDashboard() {
  return useQuery({ queryKey: queryKeys.dashboard, queryFn: () => api.dashboard.overview() })
}
