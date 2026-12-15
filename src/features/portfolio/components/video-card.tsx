import type { ReactNode } from "react"

import type { PortfolioVideo } from "@/types"
import { StatusBadge } from "@/components/shared/status-badge"
import { featuredStatus } from "@/lib/video-status"
import { VideoActionsMenu, type VideoAction } from "@/features/portfolio/components/video-actions-menu"
import { CategoryLabel } from "@/features/portfolio/components/category-label"
import { VideoThumbnail } from "@/features/portfolio/components/video-thumbnail"
import { VisibilityToggles } from "@/features/portfolio/components/visibility-toggles"
import { coverUrl, mediaNoun } from "@/features/portfolio/media"
import { formatBytes, formatDate } from "@/utils/formatters"
import { cn } from "@/lib/utils"

interface VideoCardProps {
  video: PortfolioVideo
  onAction: (action: VideoAction, video: PortfolioVideo) => void
  busy?: boolean
  /** Reorder mode: position badge + drag handle (rendered by the sortable list) instead of actions. */
  reorder?: { position: number; isDragging: boolean; handle: ReactNode }
}

export function VideoCard({ video, onAction, busy, reorder }: VideoCardProps) {
  const featured = featuredStatus(video)
  return (
    <article
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-xl border bg-card shadow-card transition-shadow hover:shadow-md",
        busy && "opacity-60",
        reorder?.isDragging && "shadow-xl ring-2 ring-foreground/15",
      )}
      aria-busy={busy}
    >
      <div className="relative">
        <button
          type="button"
          onClick={() => onAction("preview", video)}
          disabled={Boolean(reorder)}
          className="block w-full outline-none focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:ring-inset disabled:cursor-default"
          aria-label={`Preview ${mediaNoun(video)} ${video.title}`}
        >
          <VideoThumbnail src={coverUrl(video)} title={video.title} showPlay={!reorder} mediaType={video.media_type} />
        </button>
        {featured ? (
          <div className="pointer-events-none absolute top-2 left-2">
            <StatusBadge status={featured} className="shadow-sm" />
          </div>
        ) : null}
        {reorder ? (
          <span className="absolute top-2 right-2 inline-flex size-7 items-center justify-center rounded-md bg-black/70 text-caption font-semibold text-white tabular-nums">
            {reorder.position}
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 items-start gap-2 p-4">
        {reorder ? <div className="-ml-1.5">{reorder.handle}</div> : null}
        <div className="min-w-0 flex-1 space-y-2">
          <h3 className="line-clamp-2 text-body leading-snug font-medium" title={video.title}>
            {video.title}
          </h3>
          <CategoryLabel category={video.category} />
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
            <StatusBadge status={video.is_published ? "published" : "draft"} />
            <span className="text-caption text-muted-foreground">
              {formatBytes(video.file_size)} · <time dateTime={video.created_at ?? undefined}>{formatDate(video.created_at)}</time>
            </span>
          </div>
        </div>
        {!reorder ? <VideoActionsMenu video={video} onAction={onAction} disabled={busy} className="-mr-1.5" /> : null}
      </div>
      {!reorder ? (
        <VisibilityToggles
          video={video}
          disabled={busy}
          onTogglePublished={() => onAction("toggle-published", video)}
          onToggleFeatured={() => onAction("toggle-featured", video)}
          className="border-t bg-muted/30 px-4 py-3"
        />
      ) : null}
    </article>
  )
}
