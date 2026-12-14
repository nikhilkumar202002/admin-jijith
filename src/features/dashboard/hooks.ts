import { useQuery } from "@tanstack/react-query"

import { dashboardApi } from "@/api/dashboard.api"
import { queryKeys } from "@/api/query-keys"

export function useDashboard() {
  return useQuery({ queryKey: queryKeys.dashboard, queryFn: ({ signal }) => dashboardApi.overview(signal) })
}
