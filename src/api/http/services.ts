import { http, toFormData } from "@/api/client"
import type { ServicesApi } from "@/api/contracts"
import type { ApiSuccess, Service, ServiceWritePayload } from "@/api/types"

/** key_points is sent as a JSON string so an empty list survives multipart encoding. */
function serviceForm(payload: ServiceWritePayload, method?: "PATCH") {
  return toFormData(
    {
      name: payload.name,
      description: payload.description,
      key_points: JSON.stringify(payload.key_points),
      is_active: payload.is_active,
      image: payload.image ?? undefined,
      remove_image: payload.remove_image ? true : undefined,
    },
    method,
  )
}

export const httpServicesApi: ServicesApi = {
  async list(filters = {}) {
    const params: Record<string, string> = {}
    if (filters.search) params.search = filters.search
    if (filters.is_active !== undefined) params.is_active = filters.is_active ? "1" : "0"
    const { data } = await http.get<ApiSuccess<Service[]>>("/admin/services", { params })
    return data.data
  },
  async get(id) {
    const { data } = await http.get<ApiSuccess<Service>>(`/admin/services/${id}`)
    return data.data
  },
  async create(payload) {
    const { data } = await http.post<ApiSuccess<Service>>("/admin/services", serviceForm(payload))
    return data.data
  },
  async update(id, payload) {
    const { data } = await http.post<ApiSuccess<Service>>(`/admin/services/${id}`, serviceForm(payload, "PATCH"))
    return data.data
  },
  async remove(id) {
    await http.delete(`/admin/services/${id}`)
  },
  async setActive(id, isActive) {
    const { data } = await http.patch<ApiSuccess<Service>>(`/admin/services/${id}/status`, { is_active: isActive })
    return data.data
  },
  async reorder(ids) {
    const { data } = await http.patch<ApiSuccess<Service[]>>("/admin/services/reorder", { ids })
    return data.data
  },
}
