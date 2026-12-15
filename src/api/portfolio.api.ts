import { http, uploadConfig } from "@/api/axios"
import { endpoints } from "@/api/endpoints"
import type { Saved } from "@/api/services.api"
import type { ApiMessageResponse, ApiResponse, UploadOptions } from "@/types/api.types"
import type { BulkUploadResult, PortfolioFilters, PortfolioVideo, VideoUpdatePayload, VideoUploadPayload } from "@/types/portfolio.types"
import { toFormData } from "@/utils/form-data"

function filtersToParams(filters: PortfolioFilters) {
  const params: Record<string, string> = {}
  if (filters.search) params.search = filters.search
  if (filters.category_id !== undefined) params.category_id = String(filters.category_id)
  if (filters.media_type) params.media_type = filters.media_type
  if (filters.is_featured !== undefined) params.is_featured = filters.is_featured ? "1" : "0"
  if (filters.is_published !== undefined) params.is_published = filters.is_published ? "1" : "0"
  return params
}

export const portfolioApi = {
  async list(filters: PortfolioFilters = {}, signal?: AbortSignal): Promise<PortfolioVideo[]> {
    const { data } = await http.get<ApiResponse<PortfolioVideo[]>>(endpoints.portfolio.list, { params: filtersToParams(filters), signal })
    return data.data
  },
  async get(id: number, signal?: AbortSignal): Promise<PortfolioVideo> {
    const { data } = await http.get<ApiResponse<PortfolioVideo>>(endpoints.portfolio.detail(id), { signal })
    return data.data
  },
  /**
   * Single upload of one video (optional thumbnail) or one image, with an optional title.
   * New items default to draft and not featured.
   */
  async upload(payload: VideoUploadPayload, options: UploadOptions = {}): Promise<Saved<PortfolioVideo>> {
    const form = toFormData({
      video: payload.video,
      image: payload.image,
      title: payload.title?.trim() || undefined,
      thumbnail: payload.thumbnail ?? undefined,
      category_id: payload.category_id ?? undefined,
      is_featured: payload.is_featured ?? false,
      is_published: payload.is_published ?? false,
    })
    const { data } = await http.post<ApiResponse<PortfolioVideo>>(endpoints.portfolio.list, form, uploadConfig(options))
    return { data: data.data, message: data.message ?? "" }
  },
  /**
   * Bulk upload (`videos[n]`): titles come from file names, no thumbnails, saved as drafts.
   * Resolves on full (201) and partial (200) success — check `result.failed`.
   * Rejects when nothing was stored (500) or the request failed as a whole.
   * Progress covers the combined request body, not individual files.
   */
  async bulkUpload(files: File[], options: UploadOptions & { categoryId?: number | null } = {}): Promise<{ result: BulkUploadResult; message: string }> {
    const form = new FormData()
    files.forEach((file, index) => form.append(`videos[${index}]`, file))
    // Applies to every video in the batch.
    if (options.categoryId) form.append("category_id", String(options.categoryId))
    const { data } = await http.post<ApiResponse<BulkUploadResult>>(endpoints.portfolio.bulkUpload, form, uploadConfig(options))
    return { result: data.data, message: data.message ?? "" }
  },
  /** JSON for metadata-only changes; multipart POST + _method=PATCH when files are sent. */
  async update(id: number, payload: VideoUpdatePayload, options: UploadOptions = {}): Promise<Saved<PortfolioVideo>> {
    const hasFiles = Boolean(payload.video || payload.image || payload.thumbnail)
    const response = hasFiles
      ? await http.post<ApiResponse<PortfolioVideo>>(
          endpoints.portfolio.detail(id),
          // Multipart cannot carry null: an empty value clears the category (backend treats "" as null).
          toFormData({ ...payload, category_id: payload.category_id === null ? "" : payload.category_id }, { method: "PATCH" }),
          uploadConfig(options),
        )
      : await http.patch<ApiResponse<PortfolioVideo>>(endpoints.portfolio.detail(id), payload, { signal: options.signal })
    return { data: response.data.data, message: response.data.message ?? "" }
  },
  async remove(id: number): Promise<string> {
    const { data } = await http.delete<ApiMessageResponse>(endpoints.portfolio.detail(id))
    return data.message
  },
  async setFeatured(id: number, isFeatured: boolean): Promise<Saved<PortfolioVideo>> {
    const { data } = await http.patch<ApiResponse<PortfolioVideo>>(endpoints.portfolio.featured(id), { is_featured: isFeatured })
    return { data: data.data, message: data.message ?? "" }
  },
  async setPublished(id: number, isPublished: boolean): Promise<Saved<PortfolioVideo>> {
    const { data } = await http.patch<ApiResponse<PortfolioVideo>>(endpoints.portfolio.status(id), { is_published: isPublished })
    return { data: data.data, message: data.message ?? "" }
  },
  /** Every item id (videos and images) exactly once (drafts included) → the saved order. */
  async reorder(ids: number[]): Promise<Saved<PortfolioVideo[]>> {
    const { data } = await http.patch<ApiResponse<PortfolioVideo[]>>(endpoints.portfolio.reorder, { ids })
    return { data: data.data, message: data.message ?? "" }
  },
}
