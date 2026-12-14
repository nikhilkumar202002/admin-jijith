import { isAxiosError } from "axios"

import type { ApiValidationErrorBody } from "@/api/types"

/** Normalised error thrown by every API module (HTTP and mock). */
export class ApiError extends Error {
  readonly status: number
  readonly fieldErrors: Record<string, string[]>

  constructor(message: string, status = 0, fieldErrors: Record<string, string[]> = {}) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.fieldErrors = fieldErrors
  }

  get isValidation() {
    return this.status === 422
  }

  get isUnauthorized() {
    return this.status === 401
  }

  get isCancelled() {
    return this.status === -1
  }

  firstFieldError(field: string): string | undefined {
    return this.fieldErrors[field]?.[0]
  }
}

function hasMessage(value: unknown): value is { message: string } {
  return typeof value === "object" && value !== null && typeof (value as { message?: unknown }).message === "string"
}

function isValidationBody(value: unknown): value is ApiValidationErrorBody {
  return hasMessage(value) && typeof (value as { errors?: unknown }).errors === "object"
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error

  if (isAxiosError(error)) {
    if (error.code === "ERR_CANCELED") return new ApiError("The request was cancelled.", -1)
    if (!error.response) {
      return new ApiError("Unable to reach the server. Check your connection and try again.", 0)
    }
    const { status, data } = error.response
    if (status === 422 && isValidationBody(data)) return new ApiError(data.message, status, data.errors)
    if (status === 429) return new ApiError("Too many attempts. Please wait a moment and try again.", status)
    if (status === 413) return new ApiError("The file is larger than the server accepts.", status)
    if (hasMessage(data)) return new ApiError(data.message, status)
    return new ApiError("Something went wrong. Please try again.", status)
  }

  if (error instanceof DOMException && error.name === "AbortError") {
    return new ApiError("The request was cancelled.", -1)
  }

  return new ApiError(error instanceof Error ? error.message : "Something went wrong. Please try again.")
}

export function getErrorMessage(error: unknown): string {
  return toApiError(error).message
}
