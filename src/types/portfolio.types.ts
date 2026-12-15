/** A portfolio item is a video (with an optional thumbnail) or an image. It never changes type. */
export type PortfolioMediaType = "video" | "image"

/**
 * PortfolioVideoResource (a portfolio item). Media URLs are short-lived signed admin preview links.
 * Video items: `video_url` (+ optional `thumbnail_url`), `image_url` is null.
 * Image items: `image_url`, `video_url` and `thumbnail_url` are null.
 */
export interface PortfolioVideo {
  id: number
  title: string
  media_type: PortfolioMediaType
  /** null = uncategorised. */
  category: PortfolioCategoryRef | null
  video_url: string | null
  image_url: string | null
  thumbnail_url: string | null
  /** For images, the stored size (JPG/PNG are converted to WebP by the server). */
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
  /** A category id, or "none" for uncategorised videos. */
  category_id?: number | "none"
  media_type?: PortfolioMediaType
  is_featured?: boolean
  is_published?: boolean
}

/** POST /admin/portfolio (StorePortfolioRequest): one video or one image, never both. */
export type VideoUploadPayload = (
  | { video: File; image?: never; thumbnail?: File | null }
  /** Image items cannot have a thumbnail; the image itself is used. */
  | { image: File; video?: never; thumbnail?: never }
) & {
  /** Optional: the backend derives a title from the file name when omitted. */
  title?: string
  /** null/omitted = uncategorised. */
  category_id?: number | null
  is_featured?: boolean
  is_published?: boolean
}

/**
 * PATCH /admin/portfolio/{id} (UpdatePortfolioRequest). Omitted fields are preserved.
 * Video items accept `video`/`thumbnail`/`remove_thumbnail`; image items accept `image` only.
 */
export interface VideoUpdatePayload {
  title?: string
  /** null removes the category. */
  category_id?: number | null
  video?: File
  image?: File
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

/** The category summary embedded in PortfolioVideoResource. */
export interface PortfolioCategoryRef {
  id: number
  name: string
  slug: string
}

/** PortfolioCategoryResource. The slug is fixed at creation and used in public filter URLs. */
export interface PortfolioCategory extends PortfolioCategoryRef {
  sort_order: number
  /** Published and unpublished videos in this category. */
  videos_count?: number
  created_at: string | null
  updated_at: string | null
}
