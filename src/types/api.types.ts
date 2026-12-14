/**
 * Response envelopes of the Laravel API (Admin controllers + bootstrap/app.php
 * exception renderer). The backend implementation is the source of truth.
 */
export interface ApiResponse<T> {
  success: boolean
  message?: string
  data: T
}

/** Success responses that carry no `data` (logout, delete, change-password). */
export interface ApiMessageResponse {
  success: boolean
  message: string
}

/** Every error body: `{ success: false, message, errors? }` (errors only on 422). */
export interface ApiErrorResponse {
  success: false
  message: string
  errors?: Record<string, string[]>
}

export interface UploadOptions {
  signal?: AbortSignal
  /** Fraction of the request body sent, 0–100 (real XHR upload progress). */
  onProgress?: (percent: number) => void
  /** Called once when the whole request body has been sent; the server is now processing it. */
  onSent?: () => void
  /** Sent as Idempotency-Key when enabled (see env.uploadIdempotency). */
  idempotencyKey?: string
}
