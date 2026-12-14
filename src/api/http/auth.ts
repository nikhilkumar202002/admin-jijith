import { http } from "@/api/client"
import type { AuthApi } from "@/api/contracts"
import type { AdminUser, ApiMessage, ApiSuccess, LoginResult } from "@/api/types"

export const httpAuthApi: AuthApi = {
  async login(payload) {
    const { data } = await http.post<ApiSuccess<LoginResult>>("/admin/login", payload)
    return data.data
  },
  async me() {
    const { data } = await http.get<ApiSuccess<AdminUser>>("/admin/me")
    return data.data
  },
  async logout() {
    await http.post<ApiMessage>("/admin/logout")
  },
  async changePassword(payload) {
    const { data } = await http.post<ApiMessage>("/admin/change-password", payload)
    return data.message
  },
}
