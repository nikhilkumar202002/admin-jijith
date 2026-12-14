import { http, uploadConfig } from "@/api/axios"
import { endpoints } from "@/api/endpoints"
import type { Saved } from "@/api/services.api"
import { env } from "@/config/env"
import type { ApiResponse, UploadOptions } from "@/types/api.types"
import type { ContactPayload, SiteSettings } from "@/types/settings.types"
import { toFormData } from "@/utils/form-data"

export const settingsApi = {
  async get(signal?: AbortSignal): Promise<SiteSettings> {
    const { data } = await http.get<ApiResponse<SiteSettings>>(endpoints.settings.show, { signal })
    return data.data
  },
  /** Partial update of the public contact details (never the admin login email). */
  async updateContact(payload: ContactPayload): Promise<Saved<SiteSettings>> {
    const { data } = await http.patch<ApiResponse<SiteSettings>>(endpoints.settings.show, payload)
    return { data: data.data, message: data.message ?? "" }
  },
  async uploadCv(file: File, options: UploadOptions = {}): Promise<Saved<SiteSettings>> {
    const { data } = await http.post<ApiResponse<SiteSettings>>(endpoints.settings.cv, toFormData({ cv: file }), uploadConfig(options))
    return { data: data.data, message: data.message ?? "" }
  },
  async removeCv(): Promise<Saved<SiteSettings>> {
    const { data } = await http.delete<ApiResponse<SiteSettings>>(endpoints.settings.cv)
    return { data: data.data, message: data.message ?? "" }
  },
  /** Public download endpoint, which sends Content-Disposition: attachment. */
  cvDownloadUrl(): string {
    return env.apiBaseUrl + endpoints.settings.publicCvDownload
  },
}
