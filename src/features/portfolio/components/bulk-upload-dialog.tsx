import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Clock,
  ImageIcon,
  ImagePlus,
  Loader2,
  RotateCw,
  Trash2,
  Upload,
  X,
} from "lucide-react"
import { useCallback, useRef, useState } from "react"
import { toast } from "sonner"

import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { VideoUploader } from "@/components/shared/video-uploader"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import { LIMITS } from "@/config/limits"
import { IMAGE_INPUT_ACCEPT } from "@/features/portfolio/media"
import { CategorySelect } from "@/features/portfolio/components/category-select"
import { useInvalidatePortfolio } from "@/features/portfolio/hooks"
import { useUploadQueue, type UploadItem } from "@/features/portfolio/use-upload-queue"
import { formatBytes, pluralize } from "@/utils/formatters"
import { cn } from "@/lib/utils"

interface BulkUploadDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function BulkUploadDialog({ open, onOpenChange }: BulkUploadDialogProps) {
  const invalidate = useInvalidatePortfolio()
  const onBatchComplete = useCallback(
    (uploaded: number) => {
      invalidate()
      toast.success(`${pluralize(uploaded, "item")} uploaded`, {
        description: "New uploads are saved as drafts at the end of your portfolio until you publish them.",
      })
    },
    [invalidate],
  )
  const queue = useUploadQueue(onBatchComplete)
  const { summary } = queue
  const [confirmClose, setConfirmClose] = useState(false)
  const [categoryId, setCategoryId] = useState<number | null>(null)

  const handleFiles = (files: File[]) => {
    const result = queue.addFiles(files)
    if (result.skippedOverLimit) {
      toast.warning(`You can upload up to ${LIMITS.video.maxFiles} files at a time`, {
        description: `${pluralize(result.skippedOverLimit, "file")} not added.`,
      })
    }
    if (result.skippedDuplicates) toast.info(`${pluralize(result.skippedDuplicates, "duplicate file")} skipped`)
  }

  const close = () => {
    queue.reset()
    setCategoryId(null)
    onOpenChange(false)
  }

  const requestClose = (next: boolean) => {
    if (next) return onOpenChange(true)
    if (summary.active) setConfirmClose(true)
    else if (summary.ready > 0) setConfirmClose(true)
    else close()
  }

  const finished = !summary.active && (summary.success > 0 || summary.error > 0)
  const canStart = summary.ready > 0 && !summary.active

  return (
    <>
      <Dialog open={open} onOpenChange={requestClose}>
        <DialogContent className="flex max-h-[min(92dvh,860px)] flex-col gap-0 p-0 sm:max-w-2xl" onInteractOutside={(e) => e.preventDefault()}>
          <DialogHeader className="border-b p-5 text-left">
            <DialogTitle className="text-section-title">Upload to portfolio</DialogTitle>
            <DialogDescription>
              Add up to {LIMITS.video.maxFiles} videos or images at once. Titles come from the file names — edit them, or add a thumbnail to a video,
              before uploading. JPG and PNG images are saved as WebP. New items are saved as drafts.
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {summary.remainingCapacity > 0 && !summary.active ? (
              <VideoUploader onFiles={handleFiles} remaining={summary.remainingCapacity} compact={queue.items.length > 0} />
            ) : null}

            {queue.items.length > 0 && summary.ready > 0 && !summary.active ? (
              <div className="flex flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-0.5">
                  <label htmlFor="upload-category" className="text-body font-medium">
                    Category
                  </label>
                  <p id="upload-category-hint" className="text-caption text-muted-foreground">
                    Applied to every file in this upload. You can change it per item later.
                  </p>
                </div>
                <CategorySelect id="upload-category" value={categoryId} onChange={setCategoryId} className="sm:w-56" aria-describedby="upload-category-hint" />
              </div>
            ) : null}

            {finished ? <UploadSummary success={summary.success} failed={summary.error} onRetry={queue.retryFailed} /> : null}

            {summary.active || finished ? (
              <div className="space-y-2" role="status" aria-live="polite">
                <div className="flex items-center justify-between text-meta">
                  <span className="font-medium">
                    {summary.active
                      ? summary.uploading + summary.queued > 0
                        ? `Uploading… ${pluralize(summary.uploading + summary.queued + summary.processing, "file")} remaining`
                        : `Saving ${pluralize(summary.processing, "file")} on the server…`
                      : `${summary.success} of ${summary.success + summary.error} uploaded`}
                  </span>
                  <span className="text-muted-foreground tabular-nums">{summary.overallProgress}%</span>
                </div>
                <Progress value={summary.overallProgress} aria-label="Overall upload progress" />
              </div>
            ) : null}

            {queue.items.length > 0 ? (
              <ul className="space-y-2" aria-label="Upload queue">
                {queue.items.map((item) => (
                  <QueueRow
                    key={item.id}
                    item={item}
                    onTitle={(title) => queue.setTitle(item.id, title)}
                    onThumbnail={(file) => {
                      const problem = queue.setThumbnail(item.id, file)
                      if (problem) toast.error("Thumbnail not added", { description: problem })
                    }}
                    onRemove={() => queue.remove(item.id)}
                    onCancel={() => queue.cancel(item.id)}
                    onRetry={() => queue.retry(item.id)}
                  />
                ))}
              </ul>
            ) : null}
          </div>

          <DialogFooter className="m-0 flex-row items-center justify-between rounded-b-xl border-t bg-muted/30 p-4 sm:justify-between">
            <p className="text-meta text-muted-foreground">
              {queue.items.length ? `${pluralize(queue.items.length, "file")}${summary.invalid ? ` · ${summary.invalid} can't be uploaded` : ""}` : "No files selected"}
            </p>
            <div className="flex gap-2">
              {summary.active ? (
                <Button variant="outline" onClick={queue.cancelAll}>
                  <Ban aria-hidden />
                  Cancel uploads
                </Button>
              ) : (
                <Button variant="outline" onClick={() => requestClose(false)}>
                  {finished && summary.ready === 0 ? "Done" : "Cancel"}
                </Button>
              )}
              {!summary.active && summary.ready > 0 ? (
                <Button variant="brand" onClick={() => queue.startAll(categoryId)} disabled={!canStart}>
                  <Upload aria-hidden />
                  Upload {pluralize(summary.ready, "file")}
                </Button>
              ) : null}
              {summary.active ? (
                <Button disabled>
                  <Loader2 className="animate-spin" aria-hidden />
                  Uploading…
                </Button>
              ) : null}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmClose}
        onOpenChange={setConfirmClose}
        title={summary.active ? "Cancel uploads in progress?" : "Discard selected files?"}
        description={
          summary.active
            ? "Files that are still uploading will be cancelled. Files that already finished uploading are kept."
            : "The files you selected haven't been uploaded yet."
        }
        confirmLabel={summary.active ? "Cancel uploads" : "Discard"}
        cancelLabel={summary.active ? "Keep uploading" : "Keep editing"}
        destructive
        onConfirm={() => {
          setConfirmClose(false)
          close()
        }}
      />
    </>
  )
}

function UploadSummary({ success, failed, onRetry }: { success: number; failed: number; onRetry: () => void }) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-lg border px-4 py-3 text-meta sm:flex-row sm:items-center",
        failed ? "border-destructive/25 bg-destructive-muted text-destructive-text" : "border-success/25 bg-success-muted text-success-text",
      )}
    >
      {failed ? <AlertCircle className="size-4 shrink-0" aria-hidden /> : <CheckCircle2 className="size-4 shrink-0" aria-hidden />}
      <p className="flex-1 font-medium">
        {success ? `${pluralize(success, "file")} uploaded.` : ""} {failed ? `${pluralize(failed, "file")} failed.` : ""}
      </p>
      {failed ? (
        <Button size="sm" variant="outline" className="self-start bg-card text-foreground sm:self-auto" onClick={onRetry}>
          <RotateCw aria-hidden />
          Retry failed
        </Button>
      ) : null}
    </div>
  )
}

interface QueueRowProps {
  item: UploadItem
  onTitle: (title: string) => void
  onThumbnail: (file: File | null) => void
  onRemove: () => void
  onCancel: () => void
  onRetry: () => void
}

function QueueRow({ item, onTitle, onThumbnail, onRemove, onCancel, onRetry }: QueueRowProps) {
  const thumbInput = useRef<HTMLInputElement>(null)
  const editable = item.status === "ready"
  const titleId = `upload-title-${item.id}`
  const isImage = item.mediaType === "image"
  // For image items the queue stores a preview of the image itself here.
  const imagePreview = isImage ? item.thumbnailUrl : null

  return (
    <li
      className={cn(
        "rounded-xl border bg-card p-3",
        (item.status === "error" || item.status === "invalid") && "border-destructive/40",
        item.status === "success" && "border-success/30",
      )}
    >
      <div className="flex gap-3">
        {isImage ? (
          <div
            className={cn(
              "relative flex aspect-video w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border text-muted-foreground sm:w-28",
              !imagePreview && "media-placeholder",
            )}
          >
            {imagePreview ? <img src={imagePreview} alt="" className="size-full object-cover" /> : <ImageIcon className="size-4" aria-hidden />}
            <span className="absolute right-1 bottom-1 rounded bg-black/60 px-1 text-[10px] font-medium text-white">Image</span>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={() => thumbInput.current?.click()}
              disabled={!editable}
              className={cn(
                "relative flex aspect-video w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/40 sm:w-28",
                !item.thumbnailUrl && "media-placeholder",
                editable && "hover:text-foreground",
              )}
              aria-label={item.thumbnail ? `Change thumbnail for ${item.title}` : `Add optional thumbnail for ${item.title}`}
            >
              {item.thumbnailUrl ? (
                <img src={item.thumbnailUrl} alt="" className="size-full object-cover" />
              ) : (
                <span className="flex flex-col items-center gap-0.5 text-caption">
                  <ImagePlus className="size-4" aria-hidden />
                  {editable ? "Thumbnail" : null}
                </span>
              )}
            </button>
            <input
              ref={thumbInput}
              type="file"
              className="sr-only"
              tabIndex={-1}
              accept={IMAGE_INPUT_ACCEPT}
              onChange={(event) => {
                onThumbnail(event.target.files?.[0] ?? null)
                event.target.value = ""
              }}
            />
          </>
        )}

        <div className="min-w-0 flex-1 space-y-1.5">
          {editable ? (
            <>
              <label htmlFor={titleId} className="sr-only">
                Title for {item.file.name}
              </label>
              <Input id={titleId} value={item.title} maxLength={LIMITS.video.titleMax} onChange={(e) => onTitle(e.target.value)} className="h-8" />
            </>
          ) : (
            <p className="truncate text-body font-medium">{item.title || item.file.name}</p>
          )}
          <p className="truncate text-caption text-muted-foreground">
            {item.file.name} · {formatBytes(item.file.size)}
            {item.thumbnail && editable && !isImage ? (
              <>
                {" · "}
                <button type="button" className="underline underline-offset-2 hover:text-foreground" onClick={() => onThumbnail(null)}>
                  Remove thumbnail
                </button>
              </>
            ) : null}
          </p>
          <RowStatus item={item} />
        </div>

        <div className="flex shrink-0 items-start">
          {item.status === "uploading" || item.status === "processing" || item.status === "queued" ? (
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={onCancel}
              aria-label={item.batchId && item.status !== "queued" ? `Cancel the batch upload that includes ${item.title}` : `Cancel upload of ${item.title}`}
            >
              <X aria-hidden />
            </Button>
          ) : item.status === "error" || item.status === "cancelled" ? (
            <div className="flex">
              <Button variant="ghost" size="icon-sm" onClick={onRetry} aria-label={`Retry upload of ${item.title}`}>
                <RotateCw aria-hidden />
              </Button>
              <Button variant="ghost" size="icon-sm" onClick={onRemove} aria-label={`Remove ${item.title} from the list`}>
                <Trash2 aria-hidden />
              </Button>
            </div>
          ) : item.status !== "success" ? (
            <Button variant="ghost" size="icon-sm" onClick={onRemove} aria-label={`Remove ${item.file.name} from the list`}>
              <Trash2 aria-hidden />
            </Button>
          ) : null}
        </div>
      </div>
    </li>
  )
}

function RowStatus({ item }: { item: UploadItem }) {
  switch (item.status) {
    case "ready":
      return null
    case "invalid":
      return (
        <p className="flex items-center gap-1 text-caption font-medium text-destructive-text">
          <AlertCircle className="size-3.5" aria-hidden />
          {item.error}
        </p>
      )
    case "queued":
      return (
        <p className="flex items-center gap-1 text-caption text-muted-foreground">
          <Clock className="size-3.5" aria-hidden />
          Waiting…
        </p>
      )
    case "uploading":
      return (
        <div className="flex items-center gap-2">
          {item.batchId ? <span className="shrink-0 text-caption text-muted-foreground">Batch</span> : null}
          <Progress
            value={item.progress}
            className="h-1.5 flex-1"
            aria-label={item.batchId ? `Batch upload progress including ${item.title}` : `Upload progress for ${item.title}`}
          />
          <span className="w-9 text-right text-caption text-muted-foreground tabular-nums">{item.progress}%</span>
        </div>
      )
    case "processing":
      return (
        <p className="flex items-center gap-1 text-caption text-muted-foreground">
          <Loader2 className="size-3.5 animate-spin" aria-hidden />
          Sent · saving on the server…
        </p>
      )
    case "verifying":
      return (
        <p className="flex items-center gap-1 text-caption text-muted-foreground">
          <Loader2 className="size-3.5 animate-spin" aria-hidden />
          Checking whether it was saved…
        </p>
      )
    case "success":
      return (
        <p className="flex items-center gap-1 text-caption font-medium text-success-text">
          <CheckCircle2 className="size-3.5" aria-hidden />
          Uploaded
        </p>
      )
    case "error":
      return (
        <p className="flex items-center gap-1 text-caption font-medium text-destructive-text">
          <AlertCircle className="size-3.5" aria-hidden />
          {item.error ?? "Upload failed."}
        </p>
      )
    case "cancelled":
      return (
        <p className="flex items-center gap-1 text-caption text-muted-foreground">
          <Ban className="size-3.5" aria-hidden />
          Cancelled
        </p>
      )
  }
}

