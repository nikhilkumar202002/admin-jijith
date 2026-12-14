import { isAxiosError } from "axios"
import type { FieldPath, FieldValues, UseFormSetError } from "react-hook-form"

import type { ApiErrorResponse } from "@/types/api.types"

export type ApiErrorKind =
  | "validation"
  | "unauthorized"
  | "forbidden"
  | "not-found"
  | "conflict"
  | "too-large"
  | "rate-limited"
  | "server"
  | "network"
  | "timeout"
  | "cancelled"
  | "unknown"

/** Normalised error thrown by every API function. */
export class ApiError extends Error {
  readonly status: number
  readonly kind: ApiErrorKind
  readonly fieldErrors: Record<string, string[]>
  /** True when the request body was fully sent before the failure (the server may have processed it). */
  readonly requestSent: boolean

  constructor(message: string, { status = 0, kind = "unknown", fieldErrors = {}, requestSent = false }: Partial<Pick<ApiError, "status" | "kind" | "fieldErrors" | "requestSent">> = {}) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.kind = kind
    this.fieldErrors = fieldErrors
    this.requestSent = requestSent
  }

  get isValidation() {
    return this.kind === "validation"
  }

  get isCancelled() {
    return this.kind === "cancelled"
  }

  /** Outcome unknown: the server may have completed the request (timeout/network after upload). */
  get outcomeUnknown() {
    return (this.kind === "timeout" || this.kind === "network") && this.requestSent
  }

  firstFieldError(field: string): string | undefined {
    return this.fieldErrors[field]?.[0]
  }

  /** The most specific message: the first field error for validation failures, otherwise the message. */
  get displayMessage(): string {
    if (this.isValidation) {
      const first = Object.values(this.fieldErrors)[0]?.[0]
      if (first) return first
    }
    return this.message
  }
}

const STATUS_KIND: Record<number, ApiErrorKind> = {
  401: "unauthorized",
  403: "forbidden",
  404: "not-found",
  409: "conflict",
  413: "too-large",
  422: "validation",
  429: "rate-limited",
}

const FALLBACK_MESSAGES: Partial<Record<ApiErrorKind, string>> = {
  unauthorized: "Your session has expired. Please sign in again.",
  forbidden: "You don't have permission to do that.",
  "not-found": "The requested item could not be found.",
  "too-large": "The upload is larger than the server allows. Upload fewer or smaller files.",
  "rate-limited": "Too many attempts. Please wait a moment and try again.",
  server: "The server ran into a problem. Please try again shortly.",
}

function isErrorBody(value: unknown): value is ApiErrorResponse {
  return typeof value === "object" && value !== null && typeof (value as { message?: unknown }).message === "string"
}

/** Convert anything thrown by Axios (or elsewhere) into an ApiError. */
export function toApiError(error: unknown, { requestSent = false }: { requestSent?: boolean } = {}): ApiError {
  if (error instanceof ApiError) return error

  if (isAxiosError(error)) {
    if (error.code === "ERR_CANCELED") return new ApiError("The request was cancelled.", { kind: "cancelled" })
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      return new ApiError(
        requestSent ? "The server took too long to respond. The upload may still have been saved." : "The request timed out. Please try again.",
        { kind: "timeout", requestSent },
      )
    }
    if (!error.response) {
      const offline = typeof navigator !== "undefined" && navigator.onLine === false
      return new ApiError(
        offline ? "You appear to be offline. Check your connection and try again." : "Unable to reach the server. Check your connection and try again.",
        { kind: "network", requestSent },
      )
    }

    const { status, data } = error.response
    const kind: ApiErrorKind = STATUS_KIND[status] ?? (status >= 500 ? "server" : "unknown")
    const body = isErrorBody(data) ? data : null
    // Laravel's 500 message in debug mode can leak internals: use a generic one.
    const message = kind === "server" || !body?.message ? (FALLBACK_MESSAGES[kind] ?? "Something went wrong. Please try again.") : body.message
    return new ApiError(message, { status, kind, fieldErrors: body?.errors ?? {} })
  }

  if (error instanceof DOMException && error.name === "AbortError") return new ApiError("The request was cancelled.", { kind: "cancelled" })
  return new ApiError("Something went wrong. Please try again.")
}

export function getErrorMessage(error: unknown): string {
  return toApiError(error).displayMessage
}

/**
 * Map Laravel validation errors onto React Hook Form fields.
 * `mapField` translates server keys (e.g. "key_points.0") to form paths
 * (e.g. "key_points.0.value"); return null to leave an error unmapped.
 * Returns the messages that could not be attached to a field.
 */
export function applyServerErrors<T extends FieldValues>(
  error: ApiError,
  setError: UseFormSetError<T>,
  mapField: (serverField: string) => FieldPath<T> | null,
): string[] {
  const unmapped: string[] = []
  let focused = false
  for (const [serverField, messages] of Object.entries(error.fieldErrors)) {
    const message = messages[0]
    if (!message) continue
    const path = mapField(serverField)
    if (path) {
      setError(path, { type: "server", message }, { shouldFocus: !focused })
      focused = true
    } else {
      unmapped.push(message)
    }
  }
  return unmapped
}

/** Field mapper for flat forms: accept server keys that exist in `fields`. */
export function directFields<T extends FieldValues>(fields: readonly FieldPath<T>[]) {
  return (serverField: string): FieldPath<T> | null => (fields.includes(serverField as FieldPath<T>) ? (serverField as FieldPath<T>) : null)
}
