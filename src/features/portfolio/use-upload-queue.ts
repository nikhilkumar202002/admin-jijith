import { useCallback, useEffect, useMemo, useRef, useState } from "react"

import { portfolioApi } from "@/api/portfolio.api"
import { IMAGE_FORMATS_LABEL, LIMITS } from "@/config/limits"
import { mediaTypeOfFile, validatePortfolioFile } from "@/features/portfolio/media"
import type { PortfolioMediaType, PortfolioVideo } from "@/types"
import { toApiError, type ApiError } from "@/utils/api-error"
import { validateFile } from "@/utils/file-validation"
import { titleFromFilename } from "@/utils/formatters"

export type UploadStatus =
  | "ready"
  | "invalid"
  | "queued"
  /** Sending the request body; `progress` is real XHR upload progress. */
  | "uploading"
  /** Body fully sent; waiting for the server to store the file. */
  | "processing"
  /** The outcome of an attempt was unknown; checking the portfolio for the video. */
  | "verifying"
  | "success"
  | "error"
  | "cancelled"

export interface UploadItem {
  id: string
  file: File
  /** From the file type; null when the format isn't supported (the item is then "invalid"). */
  mediaType: PortfolioMediaType | null
  title: string
  /** Videos only. */
  thumbnail: File | null
  /** Temporary object URL for the thumbnail preview (for images: the image itself); revoked when replaced or removed. */
  thumbnailUrl: string | null
  status: UploadStatus
  progress: number
  error: string | null
  /** Sent as Idempotency-Key on single uploads when enabled; stable across retries. */
  idempotencyKey: string
  /** Set while the item travels in a bulk request: progress then covers the whole batch. */
  batchId: string | null
  /**
   * A previous attempt may have been stored by the server (timeout or connection loss
   * after the body was sent). A retry checks the portfolio before uploading again.
   */
  needsVerification: boolean
  /** When the last attempt started (ms), used to match a possibly stored video. */
  attemptStartedAt: number | null
  videoId: number | null
  /** Category chosen when the upload was started (null = uncategorised); kept for retries. */
  categoryId: number | null
}

type Job = { kind: "single"; key: string; itemId: string } | { kind: "bulk"; key: string; itemIds: string[] }

export interface AddResult {
  added: number
  skippedOverLimit: number
  skippedDuplicates: number
}

/** Room left for multipart boundaries and form fields under the server's request limit. */
const BULK_HEADROOM_BYTES = 2 * 1024 * 1024
/** Allowed clock difference between this browser and the server when matching created_at. */
const CLOCK_SKEW_MS = 10 * 60_000

/** Mirrors the server's fallback title ("Untitled Image" for images). */
function defaultTitle(file: File, mediaType: PortfolioMediaType | null): string {
  return titleFromFilename(file.name, mediaType === "image" ? "Untitled Image" : "Untitled Video")
}

function expectedTitle(item: UploadItem): string {
  return item.title.trim() || defaultTitle(item.file, item.mediaType)
}

/** Items the bulk endpoint can store exactly as the user prepared them (it takes videos only). */
function isBulkCompatible(item: UploadItem): boolean {
  return item.mediaType === "video" && !item.thumbnail && item.title.trim() === defaultTitle(item.file, item.mediaType)
}

/** Greedy grouping within the bulk endpoint's file-count and total-size limits. */
function planJobs(items: UploadItem[]): Job[] {
  const jobs: Job[] = []
  let group: UploadItem[] = []
  let groupBytes = 0
  const maxBytes = LIMITS.video.maxBulkBytes - BULK_HEADROOM_BYTES
  const flush = () => {
    if (group.length === 1) jobs.push({ kind: "single", key: group[0].id, itemId: group[0].id })
    else if (group.length > 1) jobs.push({ kind: "bulk", key: crypto.randomUUID(), itemIds: group.map((i) => i.id) })
    group = []
    groupBytes = 0
  }
  for (const item of items) {
    if (!isBulkCompatible(item)) {
      jobs.push({ kind: "single", key: item.id, itemId: item.id })
      continue
    }
    if (group.length >= LIMITS.video.maxFiles || groupBytes + item.file.size > maxBytes) flush()
    group.push(item)
    groupBytes += item.file.size
  }
  flush()
  return jobs
}

/**
 * Whether a failed upload may still have been stored by the server. Lost responses
 * (network errors, timeouts) are always checked: browsers don't reliably report the
 * final upload-progress event, so "fully sent" can't be relied on. A cancel only
 * counts once the body was fully sent; a 5xx may follow a partial save.
 */
function mayHaveBeenStored(error: ApiError, sent: boolean): boolean {
  if (error.kind === "network" || error.kind === "timeout") return true
  return sent && (error.isCancelled || error.kind === "server")
}

function uploadErrorMessage(error: ApiError, prefix?: string): string {
  const field = (name: string) => error.firstFieldError(prefix ? `${prefix}.${name}` : name)
  return field("video") ?? field("image") ?? field("thumbnail") ?? field("title") ?? error.displayMessage
}

/**
 * Upload queue for portfolio items (videos and images).
 *
 * Strategy:
 * - Images, and videos with an edited title or a thumbnail, go to POST /admin/portfolio one by one.
 * - Videos that keep the file-name title and have no thumbnail are grouped into
 *   POST /admin/portfolio/bulk-upload requests within the server's limits
 *   (max files, max total size). Only batch-level progress exists for those.
 * - At most LIMITS.video.concurrency requests run at once.
 * - A file is only ever sent through one strategy per attempt; files that
 *   succeeded are never sent again. Failed bulk items are retried individually.
 * - When the outcome is unknown (timeout, connection loss or cancel after the body
 *   was sent, 5xx, 409) the portfolio is fetched and searched for the video before
 *   the item is reported as failed or uploaded again.
 */
export function useUploadQueue(onBatchComplete?: (uploaded: number) => void) {
  const [items, setItems] = useState<UploadItem[]>([])
  const itemsRef = useRef<UploadItem[]>([])
  const jobs = useRef<Job[]>([])
  const running = useRef(new Map<string, AbortController>())
  /** Server ids already attributed to an item, so one video never satisfies two items. */
  const claimed = useRef(new Set<number>())
  const successesSinceNotify = useRef(0)
  const onBatchCompleteRef = useRef(onBatchComplete)
  useEffect(() => {
    onBatchCompleteRef.current = onBatchComplete
  }, [onBatchComplete])

  const commit = useCallback((next: UploadItem[]) => {
    itemsRef.current = next
    setItems(next)
  }, [])

  const patch = useCallback(
    (ids: string | string[], value: Partial<UploadItem> | ((item: UploadItem) => Partial<UploadItem>)) => {
      const set = new Set(Array.isArray(ids) ? ids : [ids])
      commit(itemsRef.current.map((item) => (set.has(item.id) ? { ...item, ...(typeof value === "function" ? value(item) : value) } : item)))
    },
    [commit],
  )

  const get = useCallback((id: string) => itemsRef.current.find((item) => item.id === id), [])

  const markSuccess = useCallback(
    (id: string, video: PortfolioVideo | undefined) => {
      if (video) claimed.current.add(video.id)
      successesSinceNotify.current += 1
      patch(id, { status: "success", progress: 100, error: null, batchId: null, needsVerification: false, videoId: video?.id ?? null })
    },
    [patch],
  )

  /**
   * Look for videos the server may have stored. Matches on title, exact file size and
   * a creation time after the attempt started; ids already claimed are skipped.
   */
  const verify = useCallback(
    async (ids: string[], since: number, notFoundMessage: string) => {
      patch(ids, { status: "verifying", batchId: null, error: null })
      let videos: PortfolioVideo[]
      try {
        videos = await portfolioApi.list({})
      } catch {
        patch(ids, (item) => ({
          status: "error",
          needsVerification: true,
          attemptStartedAt: since,
          error: "We couldn't confirm whether this item was saved. Retry to check again before uploading it a second time.",
          progress: 0,
          ...(item.batchId ? { batchId: null } : {}),
        }))
        return
      }
      for (const id of ids) {
        const item = get(id)
        if (!item) continue
        const match = videos.find(
          (video) =>
            !claimed.current.has(video.id) &&
            video.media_type === item.mediaType &&
            video.title === expectedTitle(item) &&
            // JPG/PNG images are stored as WebP, so their stored size differs from the upload.
            (item.mediaType === "image" || video.file_size === item.file.size) &&
            (!video.created_at || Date.parse(video.created_at) >= since - CLOCK_SKEW_MS),
        )
        if (match) markSuccess(id, match)
        else patch(id, { status: "error", needsVerification: false, error: notFoundMessage, progress: 0 })
      }
    },
    [get, markSuccess, patch],
  )

  const runSingle = useCallback(
    async (itemId: string, controller: AbortController) => {
      const item = get(itemId)
      if (!item) return
      if (item.needsVerification && item.attemptStartedAt !== null) {
        await verify([itemId], item.attemptStartedAt, "The previous attempt wasn't saved. Retry to upload it again.")
        return
      }
      const startedAt = Date.now()
      let sent = false
      patch(itemId, { status: "uploading", progress: 0, error: null, batchId: null, attemptStartedAt: startedAt })
      try {
        const media = item.mediaType === "image" ? { image: item.file } : { video: item.file, thumbnail: item.thumbnail }
        const { data } = await portfolioApi.upload(
          {
            ...media,
            title: item.title.trim() || undefined,
            category_id: item.categoryId,
            is_featured: false,
            is_published: false,
          },
          {
            signal: controller.signal,
            idempotencyKey: item.idempotencyKey,
            onProgress: (progress) => {
              if (!sent) patch(itemId, { progress })
            },
            onSent: () => {
              sent = true
              patch(itemId, { status: "processing", progress: 100 })
            },
          },
        )
        markSuccess(itemId, data)
      } catch (raw) {
        const error = toApiError(raw)
        if (error.kind === "conflict") {
          patch(itemId, {
            status: "error",
            needsVerification: true,
            progress: 0,
            error: "The server is still processing an earlier attempt of this upload. Retry in a moment to check it.",
          })
        } else if (mayHaveBeenStored(error, sent)) {
          await verify([itemId], startedAt, error.isCancelled ? "Upload cancelled." : uploadErrorMessage(error))
        } else if (error.isCancelled) {
          patch(itemId, { status: "cancelled", progress: 0 })
        } else {
          patch(itemId, { status: "error", progress: 0, error: uploadErrorMessage(error) })
        }
      }
    },
    [get, markSuccess, patch, verify],
  )

  const runBulk = useCallback(
    async (job: Extract<Job, { kind: "bulk" }>, controller: AbortController) => {
      const batch = job.itemIds.map(get).filter((item): item is UploadItem => Boolean(item))
      const ids = batch.map((item) => item.id)
      const startedAt = Date.now()
      let sent = false
      patch(ids, { status: "uploading", progress: 0, error: null, batchId: job.key, attemptStartedAt: startedAt })
      try {
        const { result } = await portfolioApi.bulkUpload(
          batch.map((item) => item.file),
          {
            signal: controller.signal,
            idempotencyKey: job.key,
            // Jobs are planned per start, so every item in a batch shares one category.
            categoryId: batch[0]?.categoryId ?? null,
            onProgress: (progress) => {
              if (!sent) patch(ids, { progress })
            },
            onSent: () => {
              sent = true
              patch(ids, { status: "processing", progress: 100 })
            },
          },
        )
        // `uploaded` keeps request order with failed indexes skipped.
        const failed = new Map(result.failed.map((entry) => [entry.index, entry.message]))
        let next = 0
        ids.forEach((id, index) => {
          const message = failed.get(index)
          if (message !== undefined) patch(id, { status: "error", progress: 0, batchId: null, error: message })
          else markSuccess(id, result.uploaded[next++])
        })
      } catch (raw) {
        const error = toApiError(raw)
        if (error.kind === "conflict" || mayHaveBeenStored(error, sent)) {
          await verify(ids, startedAt, error.isCancelled ? "Upload cancelled." : "This video wasn't saved. Retry to upload it again.")
        } else if (error.isCancelled) {
          patch(ids, { status: "cancelled", progress: 0, batchId: null })
        } else if (error.isValidation) {
          // Nothing is stored when bulk validation fails; attach per-file messages where given.
          ids.forEach((id, index) =>
            patch(id, {
              status: "error",
              progress: 0,
              batchId: null,
              error: error.firstFieldError(`videos.${index}`) ?? error.firstFieldError("videos") ?? error.displayMessage,
            }),
          )
        } else {
          patch(ids, { status: "error", progress: 0, batchId: null, error: error.displayMessage })
        }
      }
    },
    [get, markSuccess, patch, verify],
  )

  // Finished jobs start the next ones through this ref (a callback can't name itself).
  const pumpRef = useRef<() => void>(() => undefined)
  const pump = useCallback(() => {
    while (running.current.size < LIMITS.video.concurrency && jobs.current.length > 0) {
      let job = jobs.current.shift() as Job
      // Items cancelled while waiting are dropped from their job.
      if (job.kind === "bulk") {
        const itemIds = job.itemIds.filter((id) => get(id)?.status === "queued")
        if (itemIds.length === 0) continue
        job = itemIds.length === 1 ? { kind: "single", key: itemIds[0], itemId: itemIds[0] } : { ...job, itemIds }
      } else if (get(job.itemId)?.status !== "queued") {
        continue
      }

      const controller = new AbortController()
      const current = job
      running.current.set(current.key, controller)
      const work = current.kind === "bulk" ? runBulk(current, controller) : runSingle(current.itemId, controller)
      void work.finally(() => {
        running.current.delete(current.key)
        pumpRef.current()
        if (running.current.size === 0 && jobs.current.length === 0 && successesSinceNotify.current > 0) {
          const uploaded = successesSinceNotify.current
          successesSinceNotify.current = 0
          onBatchCompleteRef.current?.(uploaded)
        }
      })
    }
  }, [get, runBulk, runSingle])
  useEffect(() => {
    pumpRef.current = pump
  }, [pump])

  // Abort in-flight requests and revoke previews on unmount.
  useEffect(() => {
    const controllers = running.current
    const list = itemsRef
    return () => {
      controllers.forEach((controller) => controller.abort())
      list.current.forEach((item) => item.thumbnailUrl && URL.revokeObjectURL(item.thumbnailUrl))
    }
  }, [])

  const addFiles = useCallback(
    (files: File[]): AddResult => {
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
        const mediaType = mediaTypeOfFile(file)
        const problem = validatePortfolioFile(file, mediaType)
        return {
          id: crypto.randomUUID(),
          file,
          mediaType,
          title: defaultTitle(file, mediaType),
          thumbnail: null,
          thumbnailUrl: mediaType === "image" && !problem ? URL.createObjectURL(file) : null,
          status: problem ? "invalid" : "ready",
          progress: 0,
          error: problem,
          idempotencyKey: crypto.randomUUID(),
          batchId: null,
          needsVerification: false,
          attemptStartedAt: null,
          videoId: null,
          categoryId: null,
        }
      })
      if (newItems.length) commit([...current, ...newItems])
      return { added: newItems.length, skippedOverLimit: fresh.length - accepted.length, skippedDuplicates }
    },
    [commit],
  )

  const setTitle = useCallback((id: string, title: string) => patch(id, { title: title.slice(0, LIMITS.video.titleMax) }), [patch])

  /** Returns an error message when the thumbnail is invalid. */
  const setThumbnail = useCallback(
    (id: string, file: File | null): string | null => {
      if (file) {
        if (get(id)?.mediaType !== "video") return "Only videos can have a thumbnail."
        const problem = validateFile(file, LIMITS.service.imageAccept, LIMITS.video.thumbnailMaxBytes, IMAGE_FORMATS_LABEL)
        if (problem) return problem
      }
      const item = get(id)
      if (item?.thumbnailUrl) URL.revokeObjectURL(item.thumbnailUrl)
      patch(id, { thumbnail: file, thumbnailUrl: file ? URL.createObjectURL(file) : null })
      return null
    },
    [get, patch],
  )

  const remove = useCallback(
    (id: string) => {
      const item = get(id)
      if (!item || !["ready", "invalid", "error", "cancelled"].includes(item.status)) return
      if (item.thumbnailUrl) URL.revokeObjectURL(item.thumbnailUrl)
      commit(itemsRef.current.filter((i) => i.id !== id))
    },
    [commit, get],
  )

  const startAll = useCallback((categoryId: number | null = null) => {
    const ready = itemsRef.current.filter((item) => item.status === "ready")
    if (!ready.length) return
    patch(
      ready.map((item) => item.id),
      { status: "queued", progress: 0, error: null, categoryId },
    )
    jobs.current.push(...planJobs(ready.map((item) => ({ ...item, categoryId }))))
    pump()
  }, [patch, pump])

  /** Retries always use the single-upload endpoint (after verification when needed). */
  const retryIds = useCallback(
    (ids: string[]) => {
      const retryable = ids.filter((id) => ["error", "cancelled"].includes(get(id)?.status ?? ""))
      if (!retryable.length) return
      patch(retryable, { status: "queued", progress: 0, error: null, batchId: null })
      jobs.current.push(...retryable.map((id): Job => ({ kind: "single", key: id, itemId: id })))
      pump()
    },
    [get, patch, pump],
  )

  const retry = useCallback((id: string) => retryIds([id]), [retryIds])
  const retryFailed = useCallback(
    () => retryIds(itemsRef.current.filter((i) => i.status === "error" || i.status === "cancelled").map((i) => i.id)),
    [retryIds],
  )

  /** Cancelling an item in a bulk batch cancels that whole request. */
  const cancel = useCallback(
    (id: string) => {
      const item = get(id)
      if (!item) return
      if (item.status === "queued") patch(id, { status: "cancelled" })
      else if (item.status === "uploading" || item.status === "processing") running.current.get(item.batchId ?? item.id)?.abort()
    },
    [get, patch],
  )

  const cancelAll = useCallback(() => {
    patch(
      itemsRef.current.filter((item) => item.status === "queued").map((item) => item.id),
      { status: "cancelled" },
    )
    jobs.current = []
    running.current.forEach((controller) => controller.abort())
  }, [patch])

  const reset = useCallback(() => {
    jobs.current = []
    running.current.forEach((controller) => controller.abort())
    itemsRef.current.forEach((item) => item.thumbnailUrl && URL.revokeObjectURL(item.thumbnailUrl))
    successesSinceNotify.current = 0
    commit([])
  }, [commit])

  const summary = useMemo(() => {
    const count = (...statuses: UploadStatus[]) => items.filter((i) => statuses.includes(i.status)).length
    const active = count("queued", "uploading", "processing", "verifying") > 0
    const tracked = items.filter((i) => ["queued", "uploading", "processing", "verifying", "success"].includes(i.status))
    const totalBytes = tracked.reduce((sum, i) => sum + i.file.size, 0)
    const sentBytes = tracked.reduce((sum, i) => sum + (i.file.size * (i.status === "uploading" ? i.progress : i.status === "queued" ? 0 : 100)) / 100, 0)
    return {
      total: items.length,
      ready: count("ready"),
      invalid: count("invalid"),
      queued: count("queued"),
      uploading: count("uploading"),
      processing: count("processing", "verifying"),
      success: count("success"),
      error: count("error"),
      cancelled: count("cancelled"),
      active,
      /** Share of the selected bytes sent to the server (not server processing time). */
      overallProgress: totalBytes ? Math.round((sentBytes / totalBytes) * 100) : 0,
      remainingCapacity: Math.max(0, LIMITS.video.maxFiles - items.filter((i) => i.status !== "success").length),
    }
  }, [items])

  return { items, summary, addFiles, setTitle, setThumbnail, remove, startAll, cancel, cancelAll, retry, retryFailed, reset }
}
