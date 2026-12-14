import { http, uploadConfig } from "@/api/axios"
import { endpoints } from "@/api/endpoints"
import type { ApiMessageResponse, ApiResponse } from "@/types/api.types"
import type { Service, ServiceFilters, ServiceWritePayload } from "@/types/service.types"
import { toFormData } from "@/utils/form-data"

export interface Saved<T> {
  data: T
  message: string
}

function filtersToParams(filters: ServiceFilters) {
  const params: Record<string, string> = {}
  if (filters.search) params.search = filters.search
  if (filters.is_active !== undefined) params.is_active = filters.is_active ? "1" : "0"
  return params
}

/**
 * Without a new image the payload is sent as JSON (key_points as a real array, so []
 * clears them). With an image it is multipart; key_points is JSON-encoded because
 * multipart cannot express an empty array (backend README, ServiceFormRequest).
 */
async function write(url: string, payload: ServiceWritePayload, method: "POST" | "PATCH"): Promise<Saved<Service>> {
  const body = {
    name: payload.name,
    description: payload.description,
    key_points: payload.key_points,
    is_active: payload.is_active,
    ...(method === "PATCH" && payload.remove_image && !payload.image ? { remove_image: true } : {}),
  }
  const response = payload.image
    ? await http.post<ApiResponse<Service>>(
        url,
        toFormData({ ...body, image: payload.image }, { method: method === "PATCH" ? "PATCH" : undefined, jsonArrays: ["key_points"] }),
        uploadConfig(),
      )
    : method === "PATCH"
      ? await http.patch<ApiResponse<Service>>(url, body)
      : await http.post<ApiResponse<Service>>(url, body)
  return { data: response.data.data, message: response.data.message ?? "" }
}

export const servicesApi = {
  async list(filters: ServiceFilters = {}, signal?: AbortSignal): Promise<Service[]> {
    const { data } = await http.get<ApiResponse<Service[]>>(endpoints.services.list, { params: filtersToParams(filters), signal })
    return data.data
  },
  async get(id: number, signal?: AbortSignal): Promise<Service> {
    const { data } = await http.get<ApiResponse<Service>>(endpoints.services.detail(id), { signal })
    return data.data
  },
  create(payload: ServiceWritePayload): Promise<Saved<Service>> {
    return write(endpoints.services.list, payload, "POST")
  },
  update(id: number, payload: ServiceWritePayload): Promise<Saved<Service>> {
    return write(endpoints.services.detail(id), payload, "PATCH")
  },
  async remove(id: number): Promise<string> {
    const { data } = await http.delete<ApiMessageResponse>(endpoints.services.detail(id))
    return data.message
  },
  async setActive(id: number, isActive: boolean): Promise<Saved<Service>> {
    const { data } = await http.patch<ApiResponse<Service>>(endpoints.services.status(id), { is_active: isActive })
    return { data: data.data, message: data.message ?? "" }
  },
  /** Every service id exactly once (inactive included) → the saved order. */
  async reorder(ids: number[]): Promise<Saved<Service[]>> {
    const { data } = await http.patch<ApiResponse<Service[]>>(endpoints.services.reorder, { ids })
    return { data: data.data, message: data.message ?? "" }
  },
}
