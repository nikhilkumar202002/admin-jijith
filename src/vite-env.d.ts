/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APP_NAME?: string
  readonly VITE_API_BASE_URL?: string
  readonly VITE_WEBSITE_URL?: string
  /** Development only. "mock" enables the in-memory mock API and mock authentication. */
  readonly VITE_API_MODE?: "mock" | "http"
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
