import { Film } from "lucide-react"

import { FileDropzone } from "@/components/shared/file-dropzone"
import { LIMITS, VIDEO_FORMATS_LABEL } from "@/config/limits"
import { formatBytes } from "@/utils/formatters"

interface VideoUploaderProps {
  onFiles: (files: File[]) => void
  disabled?: boolean
  remaining?: number
  compact?: boolean
}

/** Multi-file video dropzone. Validation happens in the upload queue so each file gets its own message. */
export function VideoUploader({ onFiles, disabled, remaining = LIMITS.video.maxFiles, compact }: VideoUploaderProps) {
  return (
    <FileDropzone
      accept={LIMITS.video.accept}
      multiple
      disabled={disabled}
      onFiles={onFiles}
      icon={Film}
      compact={compact}
      title="Drag videos here or click to browse"
      hint={`${VIDEO_FORMATS_LABEL} · up to ${formatBytes(LIMITS.video.maxBytes, 0)} each · ${remaining} more ${remaining === 1 ? "file" : "files"} allowed`}
    />
  )
}
