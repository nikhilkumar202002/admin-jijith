import { http } from "@/api/axios"
import { endpoints } from "@/api/endpoints"
import type { ApiResponse } from "@/types/api.types"
import type { DashboardOverview } from "@/types/dashboard.types"

export const dashboardApi = {
  async overview(signal?: AbortSignal): Promise<DashboardOverview> {
    const { data } = await http.get<ApiResponse<DashboardOverview>>(endpoints.dashboard, { signal })
    return data.data
  },
}
