import { AlertCircle, Film, Loader2, RotateCw } from "lucide-react"
import { useState } from "react"

import { portfolioApi } from "@/api/portfolio.api"
import { Button } from "@/components/ui/button"

import { StatusBadge } from "@/components/shared/status-badge"
import { featuredStatus } from "@/lib/video-status"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { formatBytes } from "@/utils/formatters"

export interface PreviewableVideo {
  id: number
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
                <PreviewPlayer key={`${video.id}:${video.video_url}`} video={video} initialSrc={video.video_url} />
              ) : (
                <div className="flex size-full flex-col items-center justify-center gap-2 text-center text-white/70">
                  <Film className="size-8" aria-hidden />
                  <p className="text-body">Video source unavailable</p>
                  <p className="max-w-xs text-caption text-white/50">The video file for this item couldn't be found on the server.</p>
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

type PlayerState = "loading" | "ready" | "refreshing" | "error"

/**
 * Plays the signed preview URL from the API (short-lived, no token in the URL).
 * If loading fails — typically because the link expired while the page was open —
 * a fresh link is fetched once from GET /admin/portfolio/{id}.
 */
function PreviewPlayer({ video, initialSrc }: { video: PreviewableVideo; initialSrc: string }) {
  const [src, setSrc] = useState(initialSrc)
  const [state, setState] = useState<PlayerState>("loading")
  const [refreshed, setRefreshed] = useState(false)

  const refresh = async () => {
    setState("refreshing")
    try {
      const fresh = await portfolioApi.get(video.id)
      if (!fresh.video_url) throw new Error("No video URL")
      setRefreshed(true)
      setSrc(fresh.video_url)
      setState("loading")
    } catch {
      setState("error")
    }
  }

  const handleError = () => {
    if (!refreshed) void refresh()
    else setState("error")
  }

  return (
    <div className="relative size-full">
      {state !== "error" ? (
        <video
          key={src}
          src={src}
          poster={video.thumbnail_url ?? undefined}
          controls
          playsInline
          preload="metadata"
          className="size-full"
          onLoadedMetadata={() => setState("ready")}
          onError={handleError}
        >
          Your browser can't play this video.
        </video>
      ) : null}
      {state === "loading" || state === "refreshing" ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center" role="status">
          <Loader2 className="size-7 animate-spin text-white/70" aria-hidden />
          <span className="sr-only">Loading video…</span>
        </div>
      ) : null}
      {state === "error" ? (
        <div className="flex size-full flex-col items-center justify-center gap-3 text-center text-white/70" role="alert">
          <AlertCircle className="size-8" aria-hidden />
          <p className="text-body">This video couldn't be loaded.</p>
          <Button
            variant="outline"
            size="sm"
            className="border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white"
            onClick={() => {
              setRefreshed(false)
              void refresh()
            }}
          >
            <RotateCw aria-hidden />
            Try again
          </Button>
        </div>
      ) : null}
    </div>
  )
}
