import { http, progressHandler, toFormData } from "@/api/client"
import type { PortfolioApi } from "@/api/contracts"
import type { ApiSuccess, PortfolioVideo } from "@/api/types"

/** Uploads can be large: no client-side timeout. */
const UPLOAD_TIMEOUT = 0

export const httpPortfolioApi: PortfolioApi = {
  async list(filters = {}) {
    const params: Record<string, string> = {}
    if (filters.search) params.search = filters.search
    if (filters.is_featured !== undefined) params.is_featured = filters.is_featured ? "1" : "0"
    if (filters.is_published !== undefined) params.is_published = filters.is_published ? "1" : "0"
    const { data } = await http.get<ApiSuccess<PortfolioVideo[]>>("/admin/portfolio", { params })
    return data.data
  },
  async get(id) {
    const { data } = await http.get<ApiSuccess<PortfolioVideo>>(`/admin/portfolio/${id}`)
    return data.data
  },
  async upload(payload, options = {}) {
    const form = toFormData({
      video: payload.video,
      title: payload.title?.trim() || undefined,
      thumbnail: payload.thumbnail ?? undefined,
      is_featured: payload.is_featured,
      is_published: payload.is_published,
    })
    const { data } = await http.post<ApiSuccess<PortfolioVideo>>("/admin/portfolio", form, {
      signal: options.signal,
      timeout: UPLOAD_TIMEOUT,
      onUploadProgress: progressHandler(options.onProgress),
      headers: options.idempotencyKey ? { "Idempotency-Key": options.idempotencyKey } : undefined,
    })
    return data.data
  },
  async update(id, payload, options = {}) {
    const hasFile = Boolean(payload.video || payload.thumbnail)
    if (!hasFile) {
      const { data } = await http.patch<ApiSuccess<PortfolioVideo>>(`/admin/portfolio/${id}`, payload)
      return data.data
    }
    const form = toFormData({ ...payload }, "PATCH")
    const { data } = await http.post<ApiSuccess<PortfolioVideo>>(`/admin/portfolio/${id}`, form, {
      signal: options.signal,
      timeout: UPLOAD_TIMEOUT,
      onUploadProgress: progressHandler(options.onProgress),
    })
    return data.data
  },
  async remove(id) {
    await http.delete(`/admin/portfolio/${id}`)
  },
  async setFeatured(id, isFeatured) {
    const { data } = await http.patch<ApiSuccess<PortfolioVideo>>(`/admin/portfolio/${id}/featured`, { is_featured: isFeatured })
    return data.data
  },
  async setPublished(id, isPublished) {
    const { data } = await http.patch<ApiSuccess<PortfolioVideo>>(`/admin/portfolio/${id}/status`, { is_published: isPublished })
    return data.data
  },
  async reorder(ids) {
    const { data } = await http.patch<ApiSuccess<PortfolioVideo[]>>("/admin/portfolio/reorder", { ids })
    return data.data
  },
}
