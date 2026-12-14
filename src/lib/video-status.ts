import type { StatusKind } from "@/components/shared/status-badge"

/** Derive the featured badge for a video. Featured drafts are visibly different from featured published videos. */
export function featuredStatus(video: { is_featured: boolean; is_published: boolean }): StatusKind | null {
  if (!video.is_featured) return null
  return video.is_published ? "featured" : "featured-hidden"
}
