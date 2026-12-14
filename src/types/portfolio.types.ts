/** PortfolioVideoResource. `video_url`/`thumbnail_url` are short-lived signed admin preview links. */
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

/** GET /admin/portfolio query parameters. */
export interface PortfolioFilters {
  search?: string
  is_featured?: boolean
  is_published?: boolean
}

/** POST /admin/portfolio (StorePortfolioRequest). */
export interface VideoUploadPayload {
  video: File
  /** Optional: the backend derives a title from the file name when omitted. */
  title?: string
  thumbnail?: File | null
  is_featured?: boolean
  is_published?: boolean
}

/** PATCH /admin/portfolio/{id} (UpdatePortfolioRequest). Omitted fields are preserved. */
export interface VideoUpdatePayload {
  title?: string
  video?: File
  thumbnail?: File
  remove_thumbnail?: boolean
  is_featured?: boolean
  is_published?: boolean
}

/** POST /admin/portfolio/bulk-upload → data (201 all, 200 partial, 500 none). */
export interface BulkUploadResult {
  total: number
  uploaded_count: number
  failed_count: number
  /** Successfully stored videos, in request order (failed indexes skipped). */
  uploaded: PortfolioVideo[]
  failed: Array<{ index: number; filename: string; message: string }>
}
