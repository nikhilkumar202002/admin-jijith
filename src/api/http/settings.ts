import { http, progressHandler, toFormData } from "@/api/client"
import type { SettingsApi } from "@/api/contracts"
import type { ApiSuccess, SiteSettings } from "@/api/types"
import { env } from "@/config/env"

export const httpSettingsApi: SettingsApi = {
  async get() {
    const { data } = await http.get<ApiSuccess<SiteSettings>>("/admin/settings")
    return data.data
  },
  async updateContact(payload) {
    const { data } = await http.patch<ApiSuccess<SiteSettings>>("/admin/settings", payload)
    return data.data
  },
  async uploadCv(file, options = {}) {
    const { data } = await http.post<ApiSuccess<SiteSettings>>("/admin/settings/cv", toFormData({ cv: file }), {
      signal: options.signal,
      timeout: 0,
      onUploadProgress: progressHandler(options.onProgress),
    })
    return data.data
  },
  async removeCv() {
    const { data } = await http.delete<ApiSuccess<SiteSettings>>("/admin/settings/cv")
    return data.data
  },
  cvDownloadUrl(settings) {
    return settings.cv_url ? `${env.apiBaseUrl}/public/settings/cv/download` : null
  },
}
