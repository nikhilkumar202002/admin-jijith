/** DEVELOPMENT-ONLY mock Services API. */
import type { ServicesApi } from "@/api/contracts"
import type { Service, ServiceWritePayload } from "@/api/types"
import { clone, createObjectUrl, db, releaseObjectUrl } from "@/mocks/db"
import { delay, notFound, nowIso, slugify, validationError } from "@/mocks/utils"

function ordered(): Service[] {
  return [...db().services].sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)
}

function find(id: number): Service {
  const service = db().services.find((s) => s.id === id)
  if (!service) throw notFound("Service")
  return service
}

function uniqueSlug(name: string, ignoreId?: number): string {
  const base = slugify(name) || "service"
  let slug = base
  let n = 2
  while (db().services.some((s) => s.slug === slug && s.id !== ignoreId)) slug = `${base}-${n++}`
  return slug
}

function validate(payload: ServiceWritePayload) {
  if (!payload.name.trim()) throw validationError("name", "The name field is required.")
  if (!payload.description.trim()) throw validationError("description", "The description field is required.")
  if (payload.image && payload.remove_image) {
    throw validationError("image", "You cannot upload a new image and remove the image in the same request.")
  }
}

export const mockServicesApi: ServicesApi = {
  async list(filters = {}) {
    await delay()
    const term = filters.search?.trim().toLowerCase()
    return clone(
      ordered().filter(
        (s) => (!term || s.name.toLowerCase().includes(term)) && (filters.is_active === undefined || s.is_active === filters.is_active),
      ),
    )
  },
  async get(id) {
    await delay()
    return clone(find(id))
  },
  async create(payload) {
    await delay(700)
    validate(payload)
    const state = db()
    const timestamp = nowIso()
    const service: Service = {
      id: state.nextServiceId++,
      name: payload.name.trim(),
      slug: uniqueSlug(payload.name),
      description: payload.description.trim(),
      image_url: payload.image ? createObjectUrl(payload.image) : null,
      key_points: payload.key_points.map((p) => p.trim()),
      sort_order: Math.max(0, ...state.services.map((s) => s.sort_order)) + 1,
      is_active: payload.is_active,
      created_at: timestamp,
      updated_at: timestamp,
    }
    state.services.push(service)
    return clone(service)
  },
  async update(id, payload) {
    await delay(700)
    validate(payload)
    const service = find(id)
    if (payload.image || payload.remove_image) {
      releaseObjectUrl(service.image_url)
      service.image_url = payload.image ? createObjectUrl(payload.image) : null
    }
    if (service.name !== payload.name.trim()) service.slug = uniqueSlug(payload.name, id)
    Object.assign(service, {
      name: payload.name.trim(),
      description: payload.description.trim(),
      key_points: payload.key_points.map((p) => p.trim()),
      is_active: payload.is_active,
      updated_at: nowIso(),
    })
    return clone(service)
  },
  async remove(id) {
    await delay()
    const state = db()
    const service = find(id)
    releaseObjectUrl(service.image_url)
    state.services = state.services.filter((s) => s.id !== id)
  },
  async setActive(id, isActive) {
    await delay(300)
    const service = find(id)
    service.is_active = isActive
    service.updated_at = nowIso()
    return clone(service)
  },
  async reorder(ids) {
    await delay(400)
    const state = db()
    if (ids.length !== state.services.length || ids.some((id) => !state.services.some((s) => s.id === id))) {
      throw validationError("ids", "One or more ids do not exist.")
    }
    ids.forEach((id, index) => {
      find(id).sort_order = index + 1
    })
    return clone(ordered())
  },
}
