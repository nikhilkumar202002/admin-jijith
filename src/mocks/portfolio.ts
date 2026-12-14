/** DEVELOPMENT-ONLY mock Portfolio API. Uploads are simulated and kept in this browser tab only. */
import type { PortfolioApi } from "@/api/contracts"
import { ApiError } from "@/api/errors"
import type { PortfolioVideo } from "@/api/types"
import { titleFromFilename } from "@/lib/format"
import { clone, createObjectUrl, db, releaseObjectUrl } from "@/mocks/db"
import { delay, notFound, nowIso, simulateUpload, validationError } from "@/mocks/utils"

/** Idempotency keys already attempted — the first attempt of ~1 in 8 uploads fails so retry can be exercised. */
const attempted = new Set<string>()

function ordered(): PortfolioVideo[] {
  return [...db().videos].sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)
}

function find(id: number): PortfolioVideo {
  const video = db().videos.find((v) => v.id === id)
  if (!video) throw notFound("Video")
  return video
}

export const mockPortfolioApi: PortfolioApi = {
  async list(filters = {}) {
    await delay()
    const term = filters.search?.trim().toLowerCase()
    return clone(
      ordered().filter(
        (v) =>
          (!term || v.title.toLowerCase().includes(term)) &&
          (filters.is_featured === undefined || v.is_featured === filters.is_featured) &&
          (filters.is_published === undefined || v.is_published === filters.is_published),
      ),
    )
  },
  async get(id) {
    await delay()
    return clone(find(id))
  },
  async upload(payload, options = {}) {
    const key = options.idempotencyKey
    await simulateUpload(payload.video.size + (payload.thumbnail?.size ?? 0), options.onProgress, options.signal)
    if (key && !attempted.has(key)) {
      attempted.add(key)
      if (Math.random() < 0.125) throw new ApiError("The video could not be saved. Please try uploading it again.", 500)
    }
    const state = db()
    const timestamp = nowIso()
    // New uploads go first, matching how the list is presented after upload.
    state.videos.forEach((v) => {
      v.sort_order += 1
    })
    const video: PortfolioVideo = {
      id: state.nextVideoId++,
      title: payload.title?.trim() || titleFromFilename(payload.video.name),
      video_url: createObjectUrl(payload.video),
      thumbnail_url: payload.thumbnail ? createObjectUrl(payload.thumbnail) : null,
      file_size: payload.video.size,
      mime_type: payload.video.type || "video/mp4",
      is_featured: payload.is_featured ?? false,
      is_published: payload.is_published ?? false,
      sort_order: 1,
      created_at: timestamp,
      updated_at: timestamp,
    }
    state.videos.push(video)
    return clone(video)
  },
  async update(id, payload, options = {}) {
    if (payload.thumbnail && payload.remove_thumbnail) {
      throw validationError("thumbnail", "You cannot upload a new thumbnail and remove the thumbnail in the same request.")
    }
    const bytes = (payload.video?.size ?? 0) + (payload.thumbnail?.size ?? 0)
    if (bytes > 0) await simulateUpload(bytes, options.onProgress, options.signal)
    else await delay(500, options.signal)

    const video = find(id)
    if (payload.title !== undefined) video.title = payload.title.trim()
    if (payload.is_featured !== undefined) video.is_featured = payload.is_featured
    if (payload.is_published !== undefined) video.is_published = payload.is_published
    if (payload.video) {
      releaseObjectUrl(video.video_url)
      video.video_url = createObjectUrl(payload.video)
      video.file_size = payload.video.size
      video.mime_type = payload.video.type || video.mime_type
    }
    if (payload.thumbnail || payload.remove_thumbnail) {
      releaseObjectUrl(video.thumbnail_url)
      video.thumbnail_url = payload.thumbnail ? createObjectUrl(payload.thumbnail) : null
    }
    video.updated_at = nowIso()
    return clone(video)
  },
  async remove(id) {
    await delay()
    const video = find(id)
    releaseObjectUrl(video.video_url)
    releaseObjectUrl(video.thumbnail_url)
    db().videos = db().videos.filter((v) => v.id !== id)
  },
  async setFeatured(id, isFeatured) {
    await delay(300)
    const video = find(id)
    video.is_featured = isFeatured
    video.updated_at = nowIso()
    return clone(video)
  },
  async setPublished(id, isPublished) {
    await delay(300)
    const video = find(id)
    video.is_published = isPublished
    video.updated_at = nowIso()
    return clone(video)
  },
  async reorder(ids) {
    await delay(400)
    const state = db()
    if (ids.length !== state.videos.length || ids.some((id) => !state.videos.some((v) => v.id === id))) {
      throw validationError("ids", "One or more ids do not exist.")
    }
    ids.forEach((id, index) => {
      find(id).sort_order = index + 1
    })
    return clone(ordered())
  },
}
