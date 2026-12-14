/** SiteSettingResource */
export interface SiteSettings {
  id: number
  phone: string | null
  email: string | null
  /** Public URL of the CV on the media disk, or null when none exists. */
  cv_url: string | null
  created_at: string | null
  updated_at: string | null
}

/** PATCH /admin/settings (UpdateSettingsRequest: partial, at least one field). */
export interface ContactPayload {
  phone?: string
  email?: string
}
