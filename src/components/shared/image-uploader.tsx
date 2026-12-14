import { ImageIcon, RefreshCw, Trash2 } from "lucide-react"
import { useRef } from "react"
import { toast } from "sonner"

import { FileDropzone } from "@/components/shared/file-dropzone"
import { Button } from "@/components/ui/button"
import { IMAGE_FORMATS_LABEL, LIMITS } from "@/config/limits"
import { useObjectUrl } from "@/hooks/use-object-url"
import { validateFile } from "@/utils/file-validation"
import { formatBytes } from "@/utils/formatters"
import { cn } from "@/lib/utils"

interface ImageUploaderProps {
  id: string
  /** Newly selected local file (takes precedence over existingUrl). */
  file: File | null
  existingUrl: string | null
  onSelect: (file: File) => void
  onRemove: () => void
  error?: string
  disabled?: boolean
  maxBytes?: number
  aspect?: "video" | "square"
}

export function ImageUploader({
  id,
  file,
  existingUrl,
  onSelect,
  onRemove,
  error,
  disabled,
  maxBytes = LIMITS.service.imageMaxBytes,
  aspect = "video",
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const localUrl = useObjectUrl(file)
  const previewUrl = localUrl ?? existingUrl
  const accept = LIMITS.service.imageAccept

  const handle = (files: File[]) => {
    const [first] = files
    if (!first) return
    const problem = validateFile(first, accept, maxBytes, IMAGE_FORMATS_LABEL)
    if (problem) {
      toast.error(problem)
      return
    }
    onSelect(first)
  }

  const hint = `${IMAGE_FORMATS_LABEL} · up to ${formatBytes(maxBytes, 0)}`

  if (!previewUrl) {
    return (
      <FileDropzone
        id={id}
        accept={accept}
        onFiles={handle}
        disabled={disabled}
        icon={ImageIcon}
        title="Drag an image here or click to browse"
        hint={hint}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
      />
    )
  }

  return (
    <div className="space-y-3">
      <div className={cn("relative overflow-hidden rounded-xl border media-placeholder", aspect === "video" ? "aspect-video" : "aspect-square")}>
        <img src={previewUrl} alt="Selected image preview" className="size-full object-cover" />
        {file ? (
          <span className="absolute top-2 left-2 rounded-md bg-black/70 px-2 py-0.5 text-caption font-medium text-white">
            New · {formatBytes(file.size)}
          </span>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2">
        <input
          ref={inputRef}
          id={id}
          type="file"
          className="sr-only"
          tabIndex={-1}
          accept={Object.values(accept).flat().join(",")}
          onChange={(event) => {
            handle(Array.from(event.target.files ?? []))
            event.target.value = ""
          }}
        />
        <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()} disabled={disabled}>
          <RefreshCw aria-hidden />
          Replace image
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onRemove} disabled={disabled} className="text-destructive-text hover:text-destructive-text">
          <Trash2 aria-hidden />
          Remove
        </Button>
      </div>
      <p className="text-caption text-muted-foreground">{hint}</p>
    </div>
  )
}
