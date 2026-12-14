import { http } from "@/api/axios"
import { endpoints } from "@/api/endpoints"
import type { ApiMessageResponse, ApiResponse } from "@/types/api.types"
import type { AdminUser, ChangePasswordPayload, LoginPayload, LoginResult } from "@/types/auth.types"

export const authApi = {
  async login(payload: LoginPayload): Promise<LoginResult> {
    const { data } = await http.post<ApiResponse<LoginResult>>(endpoints.auth.login, payload, { skipAuthRedirect: true })
    return data.data
  },
  async me(signal?: AbortSignal): Promise<AdminUser> {
    const { data } = await http.get<ApiResponse<AdminUser>>(endpoints.auth.me, { signal })
    return data.data
  },
  /** Revokes the current token. */
  async logout(): Promise<string> {
    const { data } = await http.post<ApiMessageResponse>(endpoints.auth.logout, undefined, { skipAuthRedirect: true })
    return data.message
  },
  /** Revokes every token on success; resolves with the server message. */
  async changePassword(payload: ChangePasswordPayload): Promise<string> {
    const { data } = await http.post<ApiMessageResponse>(endpoints.auth.changePassword, payload)
    return data.message
  },
}
