
export const env = {
  appName: import.meta.env.VITE_APP_NAME ?? "Jijith Portfolio CMS",
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000/api/v1").replace(/\/+$/, ""),
  websiteUrl: (import.meta.env.VITE_WEBSITE_URL ?? "https://jijithrnair.com").replace(/\/+$/, ""),
} as const

export const IS_MOCK_API = import.meta.env.DEV && import.meta.env.VITE_API_MODE === "mock"
