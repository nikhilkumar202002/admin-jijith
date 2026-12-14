/** ServiceResource */
export interface Service {
  id: number
  name: string
  slug: string
  description: string
  image_url: string | null
  key_points: string[]
  sort_order: number
  is_active: boolean
  created_at: string | null
  updated_at: string | null
}

/** GET /admin/services query parameters. */
export interface ServiceFilters {
  search?: string
  is_active?: boolean
}

/** POST /admin/services and PATCH /admin/services/{id} (Store/UpdateServiceRequest). */
export interface ServiceWritePayload {
  name: string
  description: string
  key_points: string[]
  is_active: boolean
  /** New image to upload. Triggers a multipart request. */
  image?: File | null
  /** Update only: remove the current image. Never combined with `image`. */
  remove_image?: boolean
}
