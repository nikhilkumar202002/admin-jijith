import type { ComponentProps } from "react"

import type { PortfolioVideo } from "@/api/types"
import { DragHandle } from "@/components/shared/sortable"
import { featuredStatus, StatusBadge } from "@/components/shared/status-badge"
import { VideoActionsMenu, type VideoAction } from "@/features/portfolio/components/video-actions-menu"
import { VideoThumbnail } from "@/features/portfolio/components/video-thumbnail"
import { formatBytes, formatDate } from "@/lib/format"
import { cn } from "@/lib/utils"

interface VideoCardProps {
  video: PortfolioVideo
  onAction: (action: VideoAction, video: PortfolioVideo) => void
  busy?: boolean
  /** Reorder mode: render a drag handle instead of actions. */
  sortable?: { handleProps: ComponentProps<"button">; setActivatorRef: (el: HTMLElement | null) => void; isDragging: boolean; position: number }
}

export function VideoCard({ video, onAction, busy, sortable }: VideoCardProps) {
  const featured = featuredStatus(video)
  return (
    <article
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-xl border bg-card shadow-card transition-shadow hover:shadow-md",
        busy && "opacity-60",
        sortable?.isDragging && "shadow-xl ring-2 ring-foreground/15",
      )}
      aria-busy={busy}
    >
      <div className="relative">
        <button
          type="button"
          onClick={() => onAction("preview", video)}
          disabled={Boolean(sortable)}
          className="block w-full outline-none focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:ring-inset disabled:cursor-default"
          aria-label={`Preview ${video.title}`}
        >
          <VideoThumbnail src={video.thumbnail_url} title={video.title} showPlay={!sortable} />
        </button>
        {featured ? (
          <div className="pointer-events-none absolute top-2 left-2">
            <StatusBadge status={featured} className="shadow-sm" />
          </div>
        ) : null}
        {sortable ? (
          <span className="absolute top-2 right-2 inline-flex size-7 items-center justify-center rounded-md bg-black/70 text-caption font-semibold text-white tabular-nums">
            {sortable.position}
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 items-start gap-2 p-4">
        {sortable ? (
          <DragHandle ref={sortable.setActivatorRef} label={`Reorder ${video.title}`} className="-ml-1.5" {...sortable.handleProps} />
        ) : null}
        <div className="min-w-0 flex-1 space-y-2">
          <h3 className="line-clamp-2 text-body leading-snug font-medium" title={video.title}>
            {video.title}
          </h3>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
            <StatusBadge status={video.is_published ? "published" : "draft"} />
            <span className="text-caption text-muted-foreground">
              {formatBytes(video.file_size)} · <time dateTime={video.created_at ?? undefined}>{formatDate(video.created_at)}</time>
            </span>
          </div>
        </div>
        {!sortable ? <VideoActionsMenu video={video} onAction={onAction} disabled={busy} className="-mr-1.5" /> : null}
      </div>
    </article>
  )
}
