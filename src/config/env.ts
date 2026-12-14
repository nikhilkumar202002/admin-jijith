/**
 * Typed access to build-time environment variables.
 */
export const env = {
  appName: import.meta.env.VITE_APP_NAME ?? "Jijith Portfolio CMS",
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000/api/v1").replace(/\/+$/, ""),
  websiteUrl: (import.meta.env.VITE_WEBSITE_URL ?? "https://jijithrnair.com").replace(/\/+$/, ""),
} as const

/**
 * True only in the Vite dev server with VITE_API_MODE=mock.
 *
 * `import.meta.env.DEV` is statically replaced with `false` in production builds,
 * so every mock module referenced behind this flag is tree-shaken out of the bundle.
 */
export const IS_MOCK_API = import.meta.env.DEV && import.meta.env.VITE_API_MODE === "mock"
