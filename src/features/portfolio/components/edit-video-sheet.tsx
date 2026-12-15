import { zodResolver } from "@hookform/resolvers/zod"
import { FileImage, FileVideo, Info, Loader2, X } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"

import { directFields } from "@/utils/api-error"
import { reportFormError } from "@/lib/form-errors"
import type { PortfolioVideo, VideoUpdatePayload } from "@/types"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { FormField } from "@/components/shared/form-field"
import { fieldDescribedBy } from "@/lib/a11y"
import { ImageUploader } from "@/components/shared/image-uploader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { IMAGE_FORMATS_LABEL, LIMITS, VIDEO_FORMATS_LABEL } from "@/config/limits"
import { CategorySelect } from "@/features/portfolio/components/category-select"
import { useUpdateVideo } from "@/features/portfolio/hooks"
import { IMAGE_INPUT_ACCEPT, isImageItem, mediaNoun, VIDEO_INPUT_ACCEPT } from "@/features/portfolio/media"
import { editVideoSchema, type EditVideoValues } from "@/features/portfolio/schemas"
import { validateFile } from "@/utils/file-validation"
import { formatBytes } from "@/utils/formatters"

interface EditVideoSheetProps {
  video: PortfolioVideo | null
  onOpenChange: (open: boolean) => void
}

export function EditVideoSheet({ video, onOpenChange }: EditVideoSheetProps) {
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const [dirty, setDirty] = useState(false)

  const requestClose = (open: boolean) => {
    if (open) return
    if (dirty) setConfirmDiscard(true)
    else onOpenChange(false)
  }

  return (
    <>
      <Sheet open={Boolean(video)} onOpenChange={requestClose}>
        <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-md">
          <SheetHeader className="border-b p-5">
            <SheetTitle className="text-section-title">Edit {video ? mediaNoun(video) : "item"}</SheetTitle>
            <SheetDescription>Update the title, category, file and visibility of this {video ? mediaNoun(video) : "item"}.</SheetDescription>
          </SheetHeader>
          {video ? <EditVideoForm key={video.id} video={video} onDone={() => onOpenChange(false)} onCancel={() => requestClose(false)} onDirtyChange={setDirty} /> : null}
        </SheetContent>
      </Sheet>
      <ConfirmDialog
        open={confirmDiscard}
        onOpenChange={setConfirmDiscard}
        title="Discard unsaved changes?"
        description={`Your changes to this ${video ? mediaNoun(video) : "item"} haven't been saved.`}
        confirmLabel="Discard changes"
        cancelLabel="Keep editing"
        destructive
        onConfirm={() => {
          setConfirmDiscard(false)
          setDirty(false)
          onOpenChange(false)
        }}
      />
    </>
  )
}

interface EditVideoFormProps {
  video: PortfolioVideo
  onDone: () => void
  onCancel: () => void
  onDirtyChange: (dirty: boolean) => void
}

function EditVideoForm({ video, onDone, onCancel, onDirtyChange }: EditVideoFormProps) {
  const update = useUpdateVideo()
  const videoInput = useRef<HTMLInputElement>(null)
  const isImage = isImageItem(video)
  const noun = mediaNoun(video)
  const [progress, setProgress] = useState<number | null>(null)

  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isSubmitting, dirtyFields },
  } = useForm<EditVideoValues>({
    resolver: zodResolver(editVideoSchema),
    defaultValues: {
      title: video.title,
      category_id: video.category?.id ?? null,
      video: null,
      image: null,
      thumbnail: null,
      remove_thumbnail: false,
      is_featured: video.is_featured,
      is_published: video.is_published,
    },
  })
  const [newVideo, newImage, thumbnail, removeThumbnail, isFeatured, isPublished, title] = useWatch({
    control,
    name: ["video", "image", "thumbnail", "remove_thumbnail", "is_featured", "is_published", "title"],
  })
  const newFile = isImage ? newImage : newVideo

  const isDirty = Object.keys(dirtyFields).length > 0
  // Report dirtiness to the sheet so closing with unsaved changes can be confirmed.
  useEffect(() => {
    onDirtyChange(isDirty)
  }, [isDirty, onDirtyChange])

  const onSubmit = handleSubmit(async (values) => {
    const payload: VideoUpdatePayload = {}
    if (values.title.trim() !== video.title) payload.title = values.title.trim()
    if (values.category_id !== (video.category?.id ?? null)) payload.category_id = values.category_id
    // The server rejects video/thumbnail on image items and image on video items.
    if (isImage) {
      if (values.image) payload.image = values.image
    } else {
      if (values.video) payload.video = values.video
      if (values.thumbnail) payload.thumbnail = values.thumbnail
      else if (values.remove_thumbnail) payload.remove_thumbnail = true
    }
    if (values.is_featured !== video.is_featured) payload.is_featured = values.is_featured
    if (values.is_published !== video.is_published) payload.is_published = values.is_published

    if (Object.keys(payload).length === 0) {
      onDone()
      return
    }

    const hasFiles = Boolean(payload.video || payload.image || payload.thumbnail)
    if (hasFiles) setProgress(0)
    try {
      await update.mutateAsync({ id: video.id, payload, onProgress: hasFiles ? setProgress : undefined })
      onDirtyChange(false)
      onDone()
    } catch (error) {
      reportFormError(error, setError, directFields<EditVideoValues>(["title", "category_id", "video", "image", "thumbnail", "is_featured", "is_published"]), `Couldn't save the ${noun}`)
    } finally {
      setProgress(null)
    }
  })

  const existingThumbnail = removeThumbnail ? null : video.thumbnail_url

  return (
    <form onSubmit={onSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-6 overflow-y-auto p-5">
        <FormField id="video-title" label="Title" required error={errors.title?.message} count={title.length} maxLength={LIMITS.video.titleMax}>
          <Input
            id="video-title"
            aria-invalid={Boolean(errors.title)}
            aria-describedby={fieldDescribedBy("video-title", { error: errors.title })}
            {...register("title")}
          />
        </FormField>

        <Controller
          control={control}
          name="category_id"
          render={({ field }) => (
            <FormField
              id="video-category"
              label="Category"
              error={errors.category_id?.message}
              description="Used for the filter tabs on your portfolio page."
            >
              <CategorySelect
                id="video-category"
                value={field.value}
                onChange={field.onChange}
                aria-invalid={Boolean(errors.category_id)}
                aria-describedby={fieldDescribedBy("video-category", { error: errors.category_id, description: true })}
              />
            </FormField>
          )}
        />

        <div className="space-y-2">
          <p className="text-body font-medium" id="replace-file-label">
            {isImage ? "Image file" : "Video file"}
          </p>
          <div className="flex items-center gap-3 rounded-lg border p-3">
            {isImage && video.image_url && !newImage ? (
              <img src={video.image_url} alt="" className="size-9 shrink-0 rounded-lg object-cover" />
            ) : (
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted">
                {isImage ? <FileImage className="size-4 text-muted-foreground" aria-hidden /> : <FileVideo className="size-4 text-muted-foreground" aria-hidden />}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-body font-medium">{newFile ? newFile.name : `Current ${noun}`}</p>
              <p className="text-caption text-muted-foreground">
                {newFile ? `New · ${formatBytes(newFile.size)}` : `${formatBytes(video.file_size)}${video.mime_type ? ` · ${video.mime_type}` : ""}`}
              </p>
            </div>
            {newFile ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Keep the current ${noun}`}
                onClick={() => setValue(isImage ? "image" : "video", null, { shouldDirty: true })}
              >
                <X aria-hidden />
              </Button>
            ) : (
              <Button type="button" variant="outline" size="sm" onClick={() => videoInput.current?.click()} aria-describedby="replace-file-label">
                Replace
              </Button>
            )}
          </div>
          <input
            ref={videoInput}
            type="file"
            className="sr-only"
            tabIndex={-1}
            accept={isImage ? IMAGE_INPUT_ACCEPT : VIDEO_INPUT_ACCEPT}
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ""
              if (!file) return
              const problem = isImage
                ? validateFile(file, LIMITS.image.accept, LIMITS.image.maxBytes, IMAGE_FORMATS_LABEL)
                : validateFile(file, LIMITS.video.accept, LIMITS.video.maxBytes, VIDEO_FORMATS_LABEL)
              if (problem) toast.error(`${isImage ? "Image" : "Video"} not selected`, { description: problem })
              else setValue(isImage ? "image" : "video", file, { shouldDirty: true })
            }}
          />
          {(isImage ? errors.image : errors.video)?.message ? (
            <p role="alert" className="text-caption font-medium text-destructive-text">
              {(isImage ? errors.image : errors.video)?.message}
            </p>
          ) : (
            <p className="text-caption text-muted-foreground">
              {isImage
                ? `${IMAGE_FORMATS_LABEL} · up to ${formatBytes(LIMITS.image.maxBytes, 0)} and ${LIMITS.image.maxDimension} px · JPG and PNG are saved as WebP`
                : `${VIDEO_FORMATS_LABEL} · up to ${formatBytes(LIMITS.video.maxBytes, 0)}`}
            </p>
          )}
        </div>

        {!isImage ? (
          <div className="space-y-2">
            <p className="text-body font-medium">Thumbnail</p>
            <ImageUploader
              id="video-thumbnail"
              file={thumbnail}
              existingUrl={existingThumbnail}
              maxBytes={LIMITS.video.thumbnailMaxBytes}
              error={errors.thumbnail?.message}
              onSelect={(file) => {
                setValue("thumbnail", file, { shouldDirty: true })
                setValue("remove_thumbnail", false, { shouldDirty: true })
              }}
              onRemove={() => {
                setValue("thumbnail", null, { shouldDirty: true })
                if (video.thumbnail_url) setValue("remove_thumbnail", true, { shouldDirty: true })
              }}
            />
            {errors.thumbnail?.message ? (
              <p role="alert" className="text-caption font-medium text-destructive-text">
                {errors.thumbnail.message}
              </p>
            ) : null}
          </div>
        ) : null}

        <Separator />

        <div className="space-y-4">
          <Controller
            control={control}
            name="is_published"
            render={({ field }) => (
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-0.5">
                  <label htmlFor="video-published" className="text-body font-medium">
                    Published
                  </label>
                  <p id="video-published-hint" className="text-caption text-muted-foreground">
                    {field.value ? "Visible on your portfolio page." : "Draft — hidden from your website."}
                  </p>
                </div>
                <Switch id="video-published" checked={field.value} onCheckedChange={field.onChange} aria-describedby="video-published-hint" />
              </div>
            )}
          />
          <Controller
            control={control}
            name="is_featured"
            render={({ field }) => (
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-0.5">
                  <label htmlFor="video-featured" className="text-body font-medium">
                    Featured
                  </label>
                  <p id="video-featured-hint" className="text-caption text-muted-foreground">
                    Featured items appear on your homepage.
                  </p>
                </div>
                <Switch id="video-featured" checked={field.value} onCheckedChange={field.onChange} aria-describedby="video-featured-hint" />
              </div>
            )}
          />
          {isFeatured && !isPublished ? (
            <p className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning-muted px-3 py-2 text-meta text-warning-text" role="status">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
              This {noun} is featured but not published, so it won't appear on the homepage until you publish it.
            </p>
          ) : null}
        </div>
      </div>

      <SheetFooter className="border-t bg-muted/30 p-4">
        {progress !== null ? (
          <div className="mb-1 space-y-1.5" role="status" aria-live="polite">
            <div className="flex justify-between text-caption text-muted-foreground">
              <span>{progress >= 100 ? "Saving on the server…" : "Uploading files…"}</span>
              <span className="tabular-nums">{progress}%</span>
            </div>
            <Progress value={progress} aria-label="Upload progress" />
          </div>
        ) : null}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="animate-spin" aria-hidden /> : null}
            {isSubmitting ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </SheetFooter>
    </form>
  )
}
