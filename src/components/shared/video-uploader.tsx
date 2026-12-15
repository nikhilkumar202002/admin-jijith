import { Film } from "lucide-react"

import { FileDropzone } from "@/components/shared/file-dropzone"
import { IMAGE_FORMATS_LABEL, LIMITS, VIDEO_FORMATS_LABEL } from "@/config/limits"
import { PORTFOLIO_ACCEPT } from "@/features/portfolio/media"
import { formatBytes } from "@/utils/formatters"

interface VideoUploaderProps {
  onFiles: (files: File[]) => void
  disabled?: boolean
  remaining?: number
  compact?: boolean
}

/** Multi-file dropzone for portfolio videos and images. Validation happens in the upload queue so each file gets its own message. */
export function VideoUploader({ onFiles, disabled, remaining = LIMITS.video.maxFiles, compact }: VideoUploaderProps) {
  return (
    <FileDropzone
      accept={PORTFOLIO_ACCEPT}
      multiple
      disabled={disabled}
      onFiles={onFiles}
      icon={Film}
      compact={compact}
      title="Drag videos or images here or click to browse"
      hint={`${VIDEO_FORMATS_LABEL} up to ${formatBytes(LIMITS.video.maxBytes, 0)} · ${IMAGE_FORMATS_LABEL} up to ${formatBytes(LIMITS.image.maxBytes, 0)} · ${remaining} more ${remaining === 1 ? "file" : "files"} allowed`}
    />
  )
}
