import { Film } from "lucide-react"

import { StatusBadge } from "@/components/shared/status-badge"
import { featuredStatus } from "@/lib/video-status"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { formatBytes } from "@/utils/formatters"

export interface PreviewableVideo {
  title: string
  video_url: string | null
  thumbnail_url: string | null
  file_size: number | null
  is_published: boolean
  is_featured: boolean
}

interface VideoPreviewDialogProps {
  video: PreviewableVideo | null
  onOpenChange: (open: boolean) => void
}

/** HTML5 player with native controls. The <video> element mounts only while the dialog is open. */
export function VideoPreviewDialog({ video, onOpenChange }: VideoPreviewDialogProps) {
  const featured = video ? featuredStatus(video) : null
  return (
    <Dialog open={Boolean(video)} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-3xl">
        {video ? (
          <>
            <div className="aspect-video w-full bg-black">
              {video.video_url ? (
                <video
                  key={video.video_url}
                  src={video.video_url}
                  poster={video.thumbnail_url ?? undefined}
                  controls
                  playsInline
                  preload="metadata"
                  className="size-full"
                >
                  Your browser can't play this video.
                </video>
              ) : (
                <div className="flex size-full flex-col items-center justify-center gap-2 text-center text-white/70">
                  <Film className="size-8" aria-hidden />
                  <p className="text-body">Video source unavailable</p>
                  <p className="max-w-xs text-caption text-white/50">Sample mock records have no video file. Upload a video to preview it here.</p>
                </div>
              )}
            </div>
            <DialogHeader className="gap-3 p-5 text-left">
              <DialogTitle className="pr-8 text-card-title leading-snug">{video.title}</DialogTitle>
              <DialogDescription asChild>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={video.is_published ? "published" : "draft"} />
                  {featured ? <StatusBadge status={featured} /> : null}
                  <span className="text-meta text-muted-foreground">{formatBytes(video.file_size)}</span>
                </div>
              </DialogDescription>
            </DialogHeader>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
