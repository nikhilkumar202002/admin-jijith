/**
 * Bearer token storage.
 *
 * The token lives in memory and is mirrored to sessionStorage so a page refresh
 * can restore the session (validated with GET /admin/me). sessionStorage is
 * per-tab and cleared when the tab closes, but — like any script-readable
 * storage — it is exposed to XSS. The token is never written to localStorage,
 * logs, URLs or error messages.
 */
const TOKEN_KEY = "jijith-cms:token"
const EXPIRES_KEY = "jijith-cms:token-expires-at"

let memoryToken: string | null = null
let memoryExpiresAt: number | null = null

function session(): Storage | null {
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

export const tokenStorage = {
  get(): string | null {
    if (memoryToken) return memoryToken
    const stored = session()?.getItem(TOKEN_KEY) ?? null
    if (stored) {
      memoryToken = stored
      memoryExpiresAt = Number(session()?.getItem(EXPIRES_KEY)) || null
    }
    return memoryToken
  },

  /** Unix ms when the token expires, if known. */
  expiresAt(): number | null {
    this.get()
    return memoryExpiresAt
  },

  isExpired(): boolean {
    const expiresAt = this.expiresAt()
    return expiresAt !== null && expiresAt <= Date.now()
  },

  set(token: string, expiresInSeconds: number | null): void {
    memoryToken = token
    memoryExpiresAt = expiresInSeconds ? Date.now() + expiresInSeconds * 1000 : null
    try {
      session()?.setItem(TOKEN_KEY, token)
      if (memoryExpiresAt) session()?.setItem(EXPIRES_KEY, String(memoryExpiresAt))
      else session()?.removeItem(EXPIRES_KEY)
    } catch {
      // Storage unavailable: the session simply won't survive a refresh.
    }
  },

  clear(): void {
    memoryToken = null
    memoryExpiresAt = null
    try {
      session()?.removeItem(TOKEN_KEY)
      session()?.removeItem(EXPIRES_KEY)
    } catch {
      // ignore
    }
  },
}
