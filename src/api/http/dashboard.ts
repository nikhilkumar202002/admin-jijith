import { http } from "@/api/client"
import type { DashboardApi } from "@/api/contracts"
import type { ApiSuccess, DashboardOverview } from "@/api/types"

export const httpDashboardApi: DashboardApi = {
  async overview() {
    const { data } = await http.get<ApiSuccess<DashboardOverview>>("/admin/dashboard")
    return data.data
  },
}
