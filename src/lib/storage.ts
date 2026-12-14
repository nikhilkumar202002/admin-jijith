/** Namespaced, exception-safe localStorage helpers for UI preferences and the auth token. */
const PREFIX = "jijith-cms:"

export const storageKeys = {
  theme: "theme",
  sidebarCollapsed: "sidebar-collapsed",
  portfolioView: "portfolio-view",
  authToken: "auth-token",
  authExpiresAt: "auth-expires-at",
} as const

export function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(PREFIX + key)
  } catch {
    return null
  }
}

export function writeStorage(key: string, value: string | null): void {
  try {
    if (value === null) window.localStorage.removeItem(PREFIX + key)
    else window.localStorage.setItem(PREFIX + key, value)
  } catch {
    // Storage unavailable (private mode / quota): preferences simply won't persist.
  }
}
