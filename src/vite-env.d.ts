/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APP_NAME?: string
  readonly VITE_API_BASE_URL?: string
  readonly VITE_WEBSITE_URL?: string
  /** "true" to send Idempotency-Key on uploads (needs backend CORS support). */
  readonly VITE_UPLOAD_IDEMPOTENCY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
