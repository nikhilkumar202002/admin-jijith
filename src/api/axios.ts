import axios, { type AxiosProgressEvent, type AxiosRequestConfig } from "axios"

import { endpoints } from "@/api/endpoints"
import { env } from "@/config/env"
import type { UploadOptions } from "@/types/api.types"
import { toApiError } from "@/utils/api-error"
import { tokenStorage } from "@/utils/token-storage"

/** Normal requests. */
export const DEFAULT_TIMEOUT_MS = 30_000
/** Video/CV uploads: large bodies over slow connections. */
export const UPLOAD_TIMEOUT_MS = 30 * 60_000

declare module "axios" {
  interface AxiosRequestConfig {
    /** Set by uploads: becomes true once the whole body has been sent. */
    uploadState?: { sent: boolean }
    /** Skip the global session-expired handling (login). */
    skipAuthRedirect?: boolean
  }
}

/**
 * Single Axios instance. No global Content-Type: JSON bodies get it from Axios,
 * FormData bodies get a browser-generated multipart boundary.
 */
export const http = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: DEFAULT_TIMEOUT_MS,
  headers: { Accept: "application/json" },
})

// ---------------------------------------------------------------- session expiry
type SessionExpiredListener = () => void
const listeners = new Set<SessionExpiredListener>()
let expiryNotified = false

/** Subscribe to "the stored token was rejected" (fires once per session). */
export function onSessionExpired(listener: SessionExpiredListener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Call after a successful login so a later expiry is reported again. */
export function resetSessionExpiry(): void {
  expiryNotified = false
}

http.interceptors.request.use((config) => {
  const token = tokenStorage.get()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

http.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const config: AxiosRequestConfig | undefined = axios.isAxiosError(error) ? error.config : undefined
    const apiError = toApiError(error, { requestSent: config?.uploadState?.sent ?? false })
    const isLogin = config?.url === endpoints.auth.login || config?.skipAuthRedirect
    // An invalid login is not an expired session; and only report once.
    if (apiError.kind === "unauthorized" && !isLogin && tokenStorage.get() && !expiryNotified) {
      expiryNotified = true
      listeners.forEach((listener) => listener())
    }
    return Promise.reject(apiError)
  },
)

/** Axios config for an upload with real progress, cancellation and the long timeout. */
export function uploadConfig(options: UploadOptions = {}): AxiosRequestConfig {
  const uploadState = { sent: false }
  return {
    signal: options.signal,
    timeout: UPLOAD_TIMEOUT_MS,
    uploadState,
    headers: env.uploadIdempotency && options.idempotencyKey ? { "Idempotency-Key": options.idempotencyKey } : undefined,
    onUploadProgress: (event: AxiosProgressEvent) => {
      if (event.total && event.loaded >= event.total && !uploadState.sent) {
        uploadState.sent = true
        options.onSent?.()
      }
      if (event.total) options.onProgress?.(Math.min(100, Math.round((event.loaded / event.total) * 100)))
    },
  }
}
