import { IMAGE_FORMATS_LABEL, LIMITS, VIDEO_FORMATS_LABEL } from "@/config/limits"
import type { PortfolioMediaType } from "@/types"
import { validateFile } from "@/utils/file-validation"

type MediaItem = { media_type: PortfolioMediaType }
type CoverSource = MediaItem & { image_url: string | null; thumbnail_url: string | null }

export const PORTFOLIO_FORMATS_LABEL = `${VIDEO_FORMATS_LABEL} videos or ${IMAGE_FORMATS_LABEL} images`

/** `accept` attribute / dropzone map for anything the portfolio upload takes. */
export const PORTFOLIO_ACCEPT = { ...LIMITS.video.accept, ...LIMITS.image.accept } as const

export const IMAGE_INPUT_ACCEPT = ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
export const VIDEO_INPUT_ACCEPT = ".mp4,.webm,video/mp4,video/webm"

export function isImageItem(item: MediaItem): boolean {
  return item.media_type === "image"
}

/** "video" or "image", for user-facing copy. */
export function mediaNoun(item: MediaItem): "video" | "image" {
  return isImageItem(item) ? "image" : "video"
}

/** What to show on cards and rows: the image itself, or a video's thumbnail. */
export function coverUrl(item: CoverSource): string | null {
  return isImageItem(item) ? item.image_url : item.thumbnail_url
}

/** Decide from the MIME type (or the extension when the browser gives none) whether a file is a video or an image. */
export function mediaTypeOfFile(file: File): PortfolioMediaType | null {
  const extension = `.${file.name.split(".").pop()?.toLowerCase() ?? ""}`
  const matches = (accept: Readonly<Record<string, readonly string[]>>) =>
    file.type ? Object.keys(accept).includes(file.type) : Object.values(accept).some((exts) => exts.includes(extension))
  if (matches(LIMITS.video.accept)) return "video"
  if (matches(LIMITS.image.accept)) return "image"
  return null
}

/** Client-side check matching StorePortfolioRequest (size and format; the server also checks dimensions and file contents). */
export function validatePortfolioFile(file: File, type: PortfolioMediaType | null = mediaTypeOfFile(file)): string | null {
  if (type === "image") return validateFile(file, LIMITS.image.accept, LIMITS.image.maxBytes, IMAGE_FORMATS_LABEL)
  if (type === "video") return validateFile(file, LIMITS.video.accept, LIMITS.video.maxBytes, VIDEO_FORMATS_LABEL)
  return `Unsupported format. Use ${PORTFOLIO_FORMATS_LABEL}.`
}
