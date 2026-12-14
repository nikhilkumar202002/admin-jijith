import { Film, Play } from "lucide-react"

import { cn } from "@/lib/utils"

interface VideoThumbnailProps {
  src: string | null
  title: string
  className?: string
  showPlay?: boolean
  size?: "sm" | "md"
}

/** Thumbnail image or neutral placeholder. Never loads the video itself. */
export function VideoThumbnail({ src, title, className, showPlay = true, size = "md" }: VideoThumbnailProps) {
  return (
    <div className={cn("relative aspect-video overflow-hidden bg-muted", !src && "media-placeholder", className)}>
      {src ? (
        <img src={src} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
      ) : (
        showPlay ? (
          size === "md" ? (
            <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-md bg-card/90 px-1.5 py-0.5 text-caption text-muted-foreground ring-1 ring-border">
              <Film className="size-3.5" aria-hidden />
              No thumbnail
            </span>
          ) : null
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-1 text-muted-foreground">
            <Film className={size === "sm" ? "size-4" : "size-6"} aria-hidden />
            {size === "md" ? <span className="text-caption">No thumbnail</span> : null}
          </div>
        )
      )}
      {showPlay ? (
        <span
          className={cn(
            "absolute inset-0 m-auto flex items-center justify-center rounded-full bg-black/60 text-white ring-1 ring-white/20 backdrop-blur-sm transition-transform group-hover:scale-105",
            size === "sm" ? "size-7" : "size-11",
          )}
          aria-hidden
        >
          <Play className={size === "sm" ? "size-3 translate-x-px" : "size-4.5 translate-x-px"} fill="currentColor" />
        </span>
      ) : null}
      <span className="sr-only">{title}</span>
    </div>
  )
}
