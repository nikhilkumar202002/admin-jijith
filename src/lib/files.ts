import { formatBytes } from "@/lib/format"

type AcceptMap = Readonly<Record<string, readonly string[]>>

/** Validate a file against an accept map (MIME → extensions) and size limit. Returns an error message or null. */
export function validateFile(file: File, accept: AcceptMap, maxBytes: number, formatsLabel: string): string | null {
  const extension = `.${file.name.split(".").pop()?.toLowerCase() ?? ""}`
  const mimeOk = file.type ? Object.keys(accept).includes(file.type) : false
  const extOk = Object.values(accept).some((exts) => exts.includes(extension))
  if (!mimeOk && !extOk) return `Unsupported format. Use ${formatsLabel}.`
  if (file.size > maxBytes) return `File is too large (${formatBytes(file.size)}). Maximum is ${formatBytes(maxBytes, 0)}.`
  if (file.size === 0) return "The file is empty."
  return null
}

/** Convert react-dropzone's readonly accept map to its mutable expected type. */
export function toDropzoneAccept(accept: AcceptMap): Record<string, string[]> {
  return Object.fromEntries(Object.entries(accept).map(([mime, exts]) => [mime, [...exts]]))
}

export function fileNameFromUrl(url: string | null | undefined): string | null {
  if (!url) return null
  try {
    const { pathname, hash, protocol } = new URL(url, window.location.origin)
    if (protocol === "blob:") return hash ? decodeURIComponent(hash.slice(1)) : null
    const name = decodeURIComponent(pathname.split("/").pop() ?? "")
    return name || null
  } catch {
    return null
  }
}
