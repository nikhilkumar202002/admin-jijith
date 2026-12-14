/** DEVELOPMENT-ONLY mock dashboard, computed from the in-memory store like DashboardService. */
import type { DashboardApi } from "@/api/contracts"
import { clone, db } from "@/mocks/db"
import { delay } from "@/mocks/utils"

export const mockDashboardApi: DashboardApi = {
  async overview() {
    await delay()
    const { user, services, videos, settings } = db()
    const active = services.filter((s) => s.is_active).length
    const published = videos.filter((v) => v.is_published).length
    const featured = videos.filter((v) => v.is_featured).length
    const featuredPublished = videos.filter((v) => v.is_featured && v.is_published).length
    const bytes = videos.reduce((sum, v) => sum + (v.file_size ?? 0), 0)
    const recent = [...videos]
      .sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? "") || b.id - a.id)
      .slice(0, 5)

    return clone({
      user: { id: user.id, name: user.name },
      services: { total: services.length, active, inactive: services.length - active },
      portfolio: {
        total: videos.length,
        published,
        unpublished: videos.length - published,
        featured,
        featured_published: featuredPublished,
        featured_unpublished: featured - featuredPublished,
      },
      storage: { total_video_size_bytes: bytes, total_video_size_mb: Math.round((bytes / 1048576) * 100) / 100 },
      settings: {
        phone_configured: Boolean(settings.phone),
        email_configured: Boolean(settings.email),
        cv_available: Boolean(settings.cv_url),
      },
      recent_videos: recent.map(({ id, title, video_url, thumbnail_url, is_featured, is_published, file_size, created_at }) => ({
        id,
        title,
        video_url,
        thumbnail_url,
        is_featured,
        is_published,
        file_size,
        created_at,
      })),
    })
  },
}
