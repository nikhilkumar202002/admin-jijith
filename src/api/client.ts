import axios from "axios"

import { toApiError } from "@/api/errors"
import { env } from "@/config/env"
import { readStorage, storageKeys } from "@/lib/storage"

/** Fired when the API rejects the bearer token (expired or revoked). The AuthProvider listens for it. */
export const UNAUTHORIZED_EVENT = "jijith-cms:unauthorized"

export const http = axios.create({
  baseURL: env.apiBaseUrl,
  headers: { Accept: "application/json" },
  timeout: 30_000,
})

http.interceptors.request.use((config) => {
  const token = readStorage(storageKeys.authToken)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

http.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const apiError = toApiError(error)
    const isLogin = axios.isAxiosError(error) && error.config?.url?.endsWith("/admin/login")
    if (apiError.isUnauthorized && !isLogin) {
      window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT))
    }
    return Promise.reject(apiError)
  },
)

/**
 * Laravel/PHP only parses multipart bodies on POST, so file updates are sent
 * as POST with `_method=PATCH` (see backend README).
 */
export function toFormData(fields: Record<string, string | number | boolean | Blob | null | undefined>, method?: "PATCH"): FormData {
  const form = new FormData()
  if (method) form.append("_method", method)
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined || value === null) continue
    if (value instanceof Blob) form.append(key, value)
    else if (typeof value === "boolean") form.append(key, value ? "1" : "0")
    else form.append(key, String(value))
  }
  return form
}

export function progressHandler(onProgress?: (percent: number) => void) {
  if (!onProgress) return undefined
  return (event: { loaded: number; total?: number }) => {
    if (event.total) onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)))
  }
}
