import { UploadCloud, type LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import { useDropzone } from "react-dropzone"

import { toDropzoneAccept } from "@/utils/file-validation"
import { cn } from "@/lib/utils"

interface FileDropzoneProps {
  accept: Readonly<Record<string, readonly string[]>>
  multiple?: boolean
  disabled?: boolean
  /** Receives every dropped/selected file; callers run their own validation for clear messages. */
  onFiles: (files: File[]) => void
  title: ReactNode
  hint?: ReactNode
  icon?: LucideIcon
  compact?: boolean
  className?: string
  id?: string
  "aria-describedby"?: string
  "aria-invalid"?: boolean
}

export function FileDropzone({
  accept,
  multiple = false,
  disabled,
  onFiles,
  title,
  hint,
  icon: Icon = UploadCloud,
  compact,
  className,
  id,
  ...aria
}: FileDropzoneProps) {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: toDropzoneAccept(accept),
    multiple,
    disabled,
    onDrop: (accepted, rejected) => onFiles([...accepted, ...rejected.map((r) => r.file)]),
  })

  return (
    <div
      {...getRootProps({
        role: "button",
        "aria-label": typeof title === "string" ? title : "Upload files",
        "aria-describedby": aria["aria-describedby"],
        "aria-invalid": aria["aria-invalid"],
        "aria-disabled": disabled,
      })}
      className={cn(
        "group flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-card text-center transition-colors outline-none",
        "hover:border-foreground/30 hover:bg-muted/40 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30",
        compact ? "px-4 py-6" : "px-6 py-10",
        isDragActive && "border-foreground/60 bg-brand-muted",
        aria["aria-invalid"] && "border-destructive",
        disabled && "pointer-events-none opacity-60",
        className,
      )}
    >
      <input {...getInputProps({ id })} />
      <div
        className={cn(
          "flex size-10 items-center justify-center rounded-full border bg-muted transition-colors",
          isDragActive && "border-transparent bg-brand text-brand-foreground",
        )}
      >
        <Icon className="size-5 text-muted-foreground group-hover:text-foreground" aria-hidden />
      </div>
      <div className="space-y-1">
        <p className="text-body font-medium">
          {isDragActive ? "Drop to add" : title}
        </p>
        {hint ? <p className="text-caption text-muted-foreground">{hint}</p> : null}
      </div>
    </div>
  )
}
