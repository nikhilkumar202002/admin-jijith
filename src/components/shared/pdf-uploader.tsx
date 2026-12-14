import { FileText } from "lucide-react"
import { toast } from "sonner"

import { FileDropzone } from "@/components/shared/file-dropzone"
import { Progress } from "@/components/ui/progress"
import { LIMITS } from "@/config/limits"
import { validateFile } from "@/utils/file-validation"
import { formatBytes } from "@/utils/formatters"

interface PdfUploaderProps {
  onSelect: (file: File) => void
  uploading?: boolean
  progress?: number
  fileName?: string
  title?: string
}

export function PdfUploader({ onSelect, uploading, progress = 0, fileName, title = "Drag your CV here or click to browse" }: PdfUploaderProps) {
  if (uploading) {
    return (
      <div className="space-y-3 rounded-xl border bg-card p-5" role="status" aria-live="polite">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-muted">
            <FileText className="size-5 text-muted-foreground" aria-hidden />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-body font-medium">{fileName ?? "Uploading…"}</p>
            <p className="text-caption text-muted-foreground">Uploading · {progress}%</p>
          </div>
        </div>
        <Progress value={progress} aria-label="Upload progress" />
      </div>
    )
  }

  return (
    <FileDropzone
      accept={LIMITS.cv.accept}
      icon={FileText}
      title={title}
      hint={`PDF only · up to ${formatBytes(LIMITS.cv.maxBytes, 0)}`}
      onFiles={([file]) => {
        if (!file) return
        const problem = validateFile(file, LIMITS.cv.accept, LIMITS.cv.maxBytes, "PDF")
        if (problem) toast.error(problem)
        else onSelect(file)
      }}
    />
  )
}
