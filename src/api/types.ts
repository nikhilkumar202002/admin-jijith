/**
 * API contracts — mirror the Laravel API Resources in backend/app/Http/Resources
 * and the response envelopes in the Admin controllers. Do not add fields here
 * that the backend does not return.
 */

// ---------------------------------------------------------------- Envelopes
export interface ApiSuccess<T> {
  success: true
  message?: string
  data: T
}

export interface ApiMessage {
  success: boolean
  message: string
}

/** 422 validation error body (bootstrap/app.php exception renderer). */
export interface ApiValidationErrorBody {
  success: false
  message: string
  errors: Record<string, string[]>
}

// -------------------------------------------------------------------- Auth
/** UserResource */
export interface AdminUser {
  id: number
  name: string
  email: string
}

/** POST /admin/login → data */
export interface LoginResult {
  user: AdminUser
  token: string
  token_type: "Bearer"
  /** Seconds until the token expires. */
  expires_in: number
}

export interface LoginPayload {
  email: string
  password: string
}

/** POST /admin/change-password. `password_confirmation` satisfies Laravel's `confirmed` rule. */
export interface ChangePasswordPayload {
  current_password: string
  password: string
  password_confirmation: string
}

// ---------------------------------------------------------------- Services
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

export interface ServiceFilters {
  search?: string
  is_active?: boolean
}

/** Fields accepted by POST /admin/services and PATCH /admin/services/{id}. */
export interface ServiceWritePayload {
  name: string
  description: string
  key_points: string[]
  is_active: boolean
  /** New image file to upload. */
  image?: File | null
  /** Update only: remove the current image (cannot be combined with `image`). */
  remove_image?: boolean
}

// --------------------------------------------------------------- Portfolio
/** PortfolioVideoResource. URLs are short-lived signed admin preview links. */
export interface PortfolioVideo {
  id: number
  title: string
  video_url: string | null
  thumbnail_url: string | null
  file_size: number | null
  mime_type: string | null
  is_featured: boolean
  is_published: boolean
  sort_order: number
  created_at: string | null
  updated_at: string | null
}

export interface PortfolioFilters {
  search?: string
  is_featured?: boolean
  is_published?: boolean
}

/** POST /admin/portfolio (single upload, optional thumbnail). */
export interface VideoUploadPayload {
  video: File
  title?: string
  thumbnail?: File | null
  is_featured?: boolean
  is_published?: boolean
}

/** PATCH /admin/portfolio/{id} (multipart POST + _method=PATCH when files are sent). */
export interface VideoUpdatePayload {
  title?: string
  video?: File
  thumbnail?: File
  remove_thumbnail?: boolean
  is_featured?: boolean
  is_published?: boolean
}

export interface UploadOptions {
  signal?: AbortSignal
  /** 0–100 */
  onProgress?: (percent: number) => void
  /** Sent as the Idempotency-Key header so retries never create duplicates. */
  idempotencyKey?: string
}

// ---------------------------------------------------------------- Settings
/** SiteSettingResource */
export interface SiteSettings {
  id: number
  phone: string | null
  email: string | null
  cv_url: string | null
  created_at: string | null
  updated_at: string | null
}

export interface ContactPayload {
  phone: string
  email: string
}

// --------------------------------------------------------------- Dashboard
/** DashboardVideoResource */
export interface DashboardVideo {
  id: number
  title: string
  video_url: string | null
  thumbnail_url: string | null
  is_featured: boolean
  is_published: boolean
  file_size: number | null
  created_at: string | null
}

/** GET /admin/dashboard → data (DashboardService::overview) */
export interface DashboardOverview {
  user: { id: number; name: string }
  services: { total: number; active: number; inactive: number }
  portfolio: {
    total: number
    published: number
    unpublished: number
    featured: number
    featured_published: number
    featured_unpublished: number
  }
  storage: { total_video_size_bytes: number; total_video_size_mb: number }
  settings: { phone_configured: boolean; email_configured: boolean; cv_available: boolean }
  recent_videos: DashboardVideo[]
}
