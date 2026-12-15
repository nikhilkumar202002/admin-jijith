import type { PortfolioMediaType } from "@/types/portfolio.types"

/** DashboardVideoResource (a recent portfolio item: video or image). */
export interface DashboardVideo {
  id: number
  title: string
  media_type: PortfolioMediaType
  video_url: string | null
  image_url: string | null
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
  /** Video items only; images are not counted. */
  storage: { total_video_size_bytes: number; total_video_size_mb: number }
  settings: { phone_configured: boolean; email_configured: boolean; cv_available: boolean }
  recent_videos: DashboardVideo[]
}
