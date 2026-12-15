import { Film, ImageIcon, Play } from "lucide-react"

import type { PortfolioMediaType } from "@/types"
import { cn } from "@/lib/utils"

interface VideoThumbnailProps {
  src: string | null
  title: string
  className?: string
  /** Play badge for videos. Ignored for image items. */
  showPlay?: boolean
  size?: "sm" | "md"
  mediaType?: PortfolioMediaType
}

/** Cover of a portfolio item (a video's thumbnail or the image itself) or a neutral placeholder. Never loads a video. */
export function VideoThumbnail({ src, title, className, showPlay = true, size = "md", mediaType = "video" }: VideoThumbnailProps) {
  const isImage = mediaType === "image"
  const play = showPlay && !isImage
  const Icon = isImage ? ImageIcon : Film
  const missing = isImage ? "Image unavailable" : "No thumbnail"
  return (
    <div className={cn("relative aspect-video overflow-hidden bg-muted", !src && "media-placeholder", className)}>
      {src ? (
        <img src={src} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
      ) : play ? (
        size === "md" ? (
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-md bg-card/90 px-1.5 py-0.5 text-caption text-muted-foreground ring-1 ring-border">
            <Icon className="size-3.5" aria-hidden />
            {missing}
          </span>
        ) : null
      ) : (
        <div className="flex size-full flex-col items-center justify-center gap-1 text-muted-foreground">
          <Icon className={size === "sm" ? "size-4" : "size-6"} aria-hidden />
          {size === "md" ? <span className="text-caption">{missing}</span> : null}
        </div>
      )}
      {play ? (
        <span
          className={cn(
            "absolute inset-0 m-auto flex items-center justify-center rounded-full bg-black/60 text-white ring-1 ring-white/20 backdrop-blur-sm transition-transform group-hover:scale-105",
            size === "sm" ? "size-7" : "size-11",
          )}
          aria-hidden
        >
          <Play className={size === "sm" ? "size-3 translate-x-px" : "size-4.5 translate-x-px"} fill="currentColor" />
        </span>
      ) : isImage && size === "md" && src ? (
        <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-md bg-black/60 px-1.5 py-0.5 text-caption text-white ring-1 ring-white/20 backdrop-blur-sm">
          <ImageIcon className="size-3.5" aria-hidden />
          Image
        </span>
      ) : null}
      <span className="sr-only">{title}</span>
    </div>
  )
}
