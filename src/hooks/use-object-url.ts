import { useEffect } from "react"

interface Entry {
  url: string
  refs: number
  timer?: number
}

/** One object URL per Blob, reference-counted so StrictMode's mount/unmount/mount cycle doesn't revoke a URL in use. */
const entries = new WeakMap<Blob, Entry>()

function entryFor(blob: Blob): Entry {
  let entry = entries.get(blob)
  if (!entry) {
    entry = { url: URL.createObjectURL(blob), refs: 0 }
    entries.set(blob, entry)
  }
  return entry
}

/** Temporary preview URL for a local file, revoked once no component uses it any more. */
export function useObjectUrl(file: Blob | null | undefined): string | null {
  const url = file ? entryFor(file).url : null

  useEffect(() => {
    if (!file) return
    const entry = entryFor(file)
    entry.refs += 1
    window.clearTimeout(entry.timer)
    return () => {
      entry.refs -= 1
      if (entry.refs > 0) return
      entry.timer = window.setTimeout(() => {
        if (entry.refs > 0) return
        URL.revokeObjectURL(entry.url)
        entries.delete(file)
      }, 1000)
    }
  }, [file])

  return url
}
