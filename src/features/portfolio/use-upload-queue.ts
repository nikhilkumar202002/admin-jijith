import { useCallback, useEffect, useMemo, useReducer, useRef } from "react"

import { api } from "@/api"
import { toApiError } from "@/utils/api-error"
import { IMAGE_FORMATS_LABEL, LIMITS, VIDEO_FORMATS_LABEL } from "@/config/limits"
import { validateFile } from "@/utils/file-validation"
import { titleFromFilename } from "@/utils/formatters"

export type UploadStatus = "ready" | "invalid" | "queued" | "uploading" | "success" | "error" | "cancelled"

export interface UploadItem {
  id: string
  file: File
  title: string
  thumbnail: File | null
  /** Temporary object URL for the thumbnail preview; revoked when replaced or removed. */
  thumbnailUrl: string | null
  status: UploadStatus
  progress: number
  error: string | null
  /** Stable per item so retries are idempotent on the backend. */
  idempotencyKey: string
}

type Action =
  | { type: "add"; items: UploadItem[] }
  | { type: "patch"; id: string; patch: Partial<UploadItem> }
  | { type: "remove"; id: string }
  | { type: "queueReady" }
  | { type: "reset" }

function reducer(state: UploadItem[], action: Action): UploadItem[] {
  switch (action.type) {
    case "add":
      return [...state, ...action.items]
    case "patch":
      return state.map((item) => (item.id === action.id ? { ...item, ...action.patch } : item))
    case "remove":
      return state.filter((item) => item.id !== action.id)
    case "queueReady":
      return state.map((item) => (item.status === "ready" ? { ...item, status: "queued", progress: 0, error: null } : item))
    case "reset":
      return []
  }
}

export interface AddResult {
  added: number
  skippedOverLimit: number
  skippedDuplicates: number
}

/**
 * Client-side upload queue. Each file is sent with its own request to
 * POST /admin/portfolio (title + optional thumbnail), at most
 * LIMITS.video.concurrency at a time, with per-file progress, cancel and retry.
 */
export function useUploadQueue(onBatchComplete?: (uploaded: number) => void) {
  const [items, dispatch] = useReducer(reducer, [])
  const controllers = useRef(new Map<string, AbortController>())
  const started = useRef(new Set<string>())
  const itemsRef = useRef(items)
  useEffect(() => {
    itemsRef.current = items
  }, [items])

  // Revoke every remaining preview URL and abort in-flight requests on unmount.
  useEffect(() => {
    const activeControllers = controllers.current
    return () => {
      itemsRef.current.forEach((item) => item.thumbnailUrl && URL.revokeObjectURL(item.thumbnailUrl))
      activeControllers.forEach((controller) => controller.abort())
    }
  }, [])

  const patch = useCallback((id: string, value: Partial<UploadItem>) => dispatch({ type: "patch", id, patch: value }), [])

  const start = useCallback(
    async (item: UploadItem) => {
      const controller = new AbortController()
      controllers.current.set(item.id, controller)
      patch(item.id, { status: "uploading", progress: 0, error: null })
      try {
        await api.portfolio.upload(
          { video: item.file, title: item.title.trim() || titleFromFilename(item.file.name), thumbnail: item.thumbnail },
          {
            signal: controller.signal,
            idempotencyKey: item.idempotencyKey,
            onProgress: (progress) => patch(item.id, { progress: Math.min(progress, 99) }),
          },
        )
        patch(item.id, { status: "success", progress: 100 })
      } catch (error) {
        const apiError = toApiError(error)
        if (apiError.isCancelled) patch(item.id, { status: "cancelled", progress: 0 })
        else {
          const fieldMessage = apiError.firstFieldError("video") ?? apiError.firstFieldError("thumbnail") ?? apiError.firstFieldError("title")
          patch(item.id, { status: "error", error: fieldMessage ?? apiError.message })
        }
      } finally {
        controllers.current.delete(item.id)
        started.current.delete(item.id)
      }
    },
    [patch],
  )

  // Scheduler: keep up to `concurrency` uploads running.
  useEffect(() => {
    const running = items.filter((i) => i.status === "uploading").length + [...started.current].filter((id) => items.find((i) => i.id === id)?.status === "queued").length
    const slots = LIMITS.video.concurrency - running
    if (slots <= 0) return
    items
      .filter((i) => i.status === "queued" && !started.current.has(i.id))
      .slice(0, slots)
      .forEach((item) => {
        started.current.add(item.id)
        void start(item)
      })
  }, [items, start])

  // Notify once a batch finishes (nothing queued or uploading, at least one success since the last notification).
  const notifiedSuccesses = useRef(0)
  const active = items.some((i) => i.status === "queued" || i.status === "uploading")
  const successCount = items.filter((i) => i.status === "success").length
  useEffect(() => {
    if (!active && successCount > notifiedSuccesses.current) {
      onBatchComplete?.(successCount - notifiedSuccesses.current)
      notifiedSuccesses.current = successCount
    }
  }, [active, successCount, onBatchComplete])

  const addFiles = useCallback((files: File[]): AddResult => {
    const current = itemsRef.current
    const capacity = LIMITS.video.maxFiles - current.filter((i) => i.status !== "success").length
    let skippedDuplicates = 0
    const fresh = files.filter((file) => {
      const duplicate = current.some((i) => i.status !== "success" && i.file.name === file.name && i.file.size === file.size)
      if (duplicate) skippedDuplicates += 1
      return !duplicate
    })
    const accepted = fresh.slice(0, Math.max(0, capacity))
    const newItems: UploadItem[] = accepted.map((file) => {
      const problem = validateFile(file, LIMITS.video.accept, LIMITS.video.maxBytes, VIDEO_FORMATS_LABEL)
      return {
        id: crypto.randomUUID(),
        file,
        title: titleFromFilename(file.name),
        thumbnail: null,
        thumbnailUrl: null,
        status: problem ? "invalid" : "ready",
        progress: 0,
        error: problem,
        idempotencyKey: crypto.randomUUID(),
      }
    })
    if (newItems.length) dispatch({ type: "add", items: newItems })
    return { added: newItems.length, skippedOverLimit: fresh.length - accepted.length, skippedDuplicates }
  }, [])

  const setTitle = useCallback((id: string, title: string) => patch(id, { title: title.slice(0, LIMITS.video.titleMax) }), [patch])

  /** Returns an error message when the thumbnail is invalid. */
  const setThumbnail = useCallback(
    (id: string, file: File | null): string | null => {
      if (file) {
        const problem = validateFile(file, LIMITS.service.imageAccept, LIMITS.video.thumbnailMaxBytes, IMAGE_FORMATS_LABEL)
        if (problem) return problem
      }
      const item = itemsRef.current.find((i) => i.id === id)
      if (item?.thumbnailUrl) URL.revokeObjectURL(item.thumbnailUrl)
      patch(id, { thumbnail: file, thumbnailUrl: file ? URL.createObjectURL(file) : null })
      return null
    },
    [patch],
  )

  const remove = useCallback((id: string) => {
    const item = itemsRef.current.find((i) => i.id === id)
    if (!item || item.status === "uploading") return
    if (item.thumbnailUrl) URL.revokeObjectURL(item.thumbnailUrl)
    dispatch({ type: "remove", id })
  }, [])

  const startAll = useCallback(() => dispatch({ type: "queueReady" }), [])

  const cancel = useCallback(
    (id: string) => {
      const item = itemsRef.current.find((i) => i.id === id)
      if (!item) return
      if (item.status === "uploading") controllers.current.get(id)?.abort()
      else if (item.status === "queued") patch(id, { status: "cancelled" })
    },
    [patch],
  )

  const cancelAll = useCallback(() => {
    itemsRef.current.forEach((item) => {
      if (item.status === "queued") patch(item.id, { status: "cancelled" })
    })
    controllers.current.forEach((controller) => controller.abort())
  }, [patch])

  const retry = useCallback((id: string) => patch(id, { status: "queued", progress: 0, error: null }), [patch])

  const retryFailed = useCallback(() => {
    itemsRef.current.forEach((item) => {
      if (item.status === "error" || item.status === "cancelled") patch(item.id, { status: "queued", progress: 0, error: null })
    })
  }, [patch])

  const reset = useCallback(() => {
    controllers.current.forEach((controller) => controller.abort())
    itemsRef.current.forEach((item) => item.thumbnailUrl && URL.revokeObjectURL(item.thumbnailUrl))
    started.current.clear()
    notifiedSuccesses.current = 0
    dispatch({ type: "reset" })
  }, [])

  const summary = useMemo(() => {
    const count = (status: UploadStatus) => items.filter((i) => i.status === status).length
    const tracked = items.filter((i) => ["queued", "uploading", "success", "error"].includes(i.status))
    const totalBytes = tracked.reduce((sum, i) => sum + i.file.size, 0)
    const doneBytes = tracked.reduce((sum, i) => sum + (i.file.size * (i.status === "success" ? 100 : i.status === "error" ? 0 : i.progress)) / 100, 0)
    return {
      total: items.length,
      ready: count("ready"),
      invalid: count("invalid"),
      queued: count("queued"),
      uploading: count("uploading"),
      success: count("success"),
      error: count("error"),
      cancelled: count("cancelled"),
      active,
      overallProgress: totalBytes ? Math.round((doneBytes / totalBytes) * 100) : 0,
      remainingCapacity: Math.max(0, LIMITS.video.maxFiles - items.filter((i) => i.status !== "success").length),
    }
  }, [items, active])

  return { items, summary, addFiles, setTitle, setThumbnail, remove, startAll, cancel, cancelAll, retry, retryFailed, reset }
}
