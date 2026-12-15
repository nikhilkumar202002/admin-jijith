import type { PortfolioVideo } from "@/types"
import { StatusBadge } from "@/components/shared/status-badge"
import { featuredStatus } from "@/lib/video-status"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { VideoActionsMenu, type VideoAction } from "@/features/portfolio/components/video-actions-menu"
import { CategoryLabel } from "@/features/portfolio/components/category-label"
import { VideoThumbnail } from "@/features/portfolio/components/video-thumbnail"
import { VisibilityToggles } from "@/features/portfolio/components/visibility-toggles"
import { coverUrl, mediaNoun } from "@/features/portfolio/media"
import { formatBytes, formatDate } from "@/utils/formatters"
import { cn } from "@/lib/utils"

interface VideoListProps {
  videos: PortfolioVideo[]
  onAction: (action: VideoAction, video: PortfolioVideo) => void
  busyIds: Set<number>
}

export function VideoList({ videos, onAction, busyIds }: VideoListProps) {
  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-card">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/40 hover:bg-muted/40">
            <TableHead className="w-28 pl-4 sm:w-32">
              <span className="sr-only">Thumbnail</span>
            </TableHead>
            <TableHead>Title</TableHead>
            <TableHead className="hidden sm:table-cell">Category</TableHead>
            <TableHead className="hidden md:table-cell">Visibility</TableHead>
            <TableHead className="hidden lg:table-cell">Size</TableHead>
            <TableHead className="hidden xl:table-cell">Uploaded</TableHead>
            <TableHead className="w-14 pr-4">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {videos.map((video) => {
            const featured = featuredStatus(video)
            const busy = busyIds.has(video.id)
            return (
              <TableRow key={video.id} className={cn(busy && "opacity-60")} aria-busy={busy}>
                <TableCell className="pl-4">
                  <button
                    type="button"
                    onClick={() => onAction("preview", video)}
                    className="group block w-24 overflow-hidden rounded-md border outline-none focus-visible:ring-3 focus-visible:ring-ring/40 sm:w-28"
                    aria-label={`Preview ${mediaNoun(video)} ${video.title}`}
                  >
                    <VideoThumbnail src={coverUrl(video)} title={video.title} size="sm" mediaType={video.media_type} />
                  </button>
                </TableCell>
                <TableCell className="max-w-0 min-w-36 whitespace-normal">
                  <p className="truncate text-body font-medium" title={video.title}>
                    {video.title}
                  </p>
                  <p className="text-caption text-muted-foreground capitalize">{mediaNoun(video)}</p>
                  <CategoryLabel category={video.category} className="mt-1 sm:hidden" />
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 md:hidden">
                    <StatusBadge status={video.is_published ? "published" : "draft"} />
                    {featured ? <StatusBadge status={featured} /> : null}
                  </div>
                  <p className="mt-1 text-caption text-muted-foreground lg:hidden">{formatBytes(video.file_size)}</p>
                </TableCell>
                <TableCell className="hidden sm:table-cell">
                  <CategoryLabel category={video.category} />
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  <VisibilityToggles
                    video={video}
                    layout="stack"
                    disabled={busy}
                    onTogglePublished={() => onAction("toggle-published", video)}
                    onToggleFeatured={() => onAction("toggle-featured", video)}
                  />
                </TableCell>
                <TableCell className="hidden text-meta text-muted-foreground tabular-nums lg:table-cell">{formatBytes(video.file_size)}</TableCell>
                <TableCell className="hidden text-meta text-muted-foreground xl:table-cell">{formatDate(video.created_at)}</TableCell>
                <TableCell className="pr-4 text-right">
                  <VideoActionsMenu video={video} onAction={onAction} disabled={busy} />
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
