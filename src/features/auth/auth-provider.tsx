import { useQueryClient } from "@tanstack/react-query"
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react"

import { api } from "@/api"
import { UNAUTHORIZED_EVENT } from "@/api/client"
import type { AdminUser, LoginPayload } from "@/api/types"
import { AuthContext, type AuthStatus, type SignOutReason } from "@/features/auth/auth-context"
import { readStorage, storageKeys, writeStorage } from "@/lib/storage"

function storedSessionIsValid(): boolean {
  const token = readStorage(storageKeys.authToken)
  const expiresAt = Number(readStorage(storageKeys.authExpiresAt) ?? 0)
  return Boolean(token) && (!expiresAt || expiresAt > Date.now())
}

function clearStoredSession() {
  writeStorage(storageKeys.authToken, null)
  writeStorage(storageKeys.authExpiresAt, null)
}

/**
 * Bearer-token session for the single administrator (Laravel Sanctum).
 * The token is kept in localStorage and attached by the Axios interceptor.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [user, setUser] = useState<AdminUser | null>(null)
  const [status, setStatus] = useState<AuthStatus>(() => (storedSessionIsValid() ? "loading" : "unauthenticated"))
  const [signOutReason, setSignOutReason] = useState<SignOutReason>(null)

  const endSession = useCallback(
    (reason: Exclude<SignOutReason, null>) => {
      clearStoredSession()
      queryClient.clear()
      setUser(null)
      setSignOutReason(reason)
      setStatus("unauthenticated")
    },
    [queryClient],
  )

  // Restore an existing session on first load.
  useEffect(() => {
    if (status !== "loading") return
    let cancelled = false
    api.auth
      .me()
      .then((me) => {
        if (cancelled) return
        setUser(me)
        setStatus("authenticated")
      })
      .catch(() => {
        if (cancelled) return
        clearStoredSession()
        setStatus("unauthenticated")
      })
    return () => {
      cancelled = true
    }
  }, [status])

  // A 401 from any request means the token expired or was revoked.
  useEffect(() => {
    const handler = () => {
      if (readStorage(storageKeys.authToken)) endSession("expired")
    }
    window.addEventListener(UNAUTHORIZED_EVENT, handler)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handler)
  }, [endSession])

  // Proactively end the session when the token's lifetime elapses.
  useEffect(() => {
    if (status !== "authenticated") return
    const expiresAt = Number(readStorage(storageKeys.authExpiresAt) ?? 0)
    if (!expiresAt) return
    const timer = window.setTimeout(() => endSession("expired"), Math.max(0, Math.min(expiresAt - Date.now(), 2 ** 31 - 1)))
    return () => window.clearTimeout(timer)
  }, [status, endSession])

  const login = useCallback(async (payload: LoginPayload) => {
    const result = await api.auth.login(payload)
    writeStorage(storageKeys.authToken, result.token)
    writeStorage(storageKeys.authExpiresAt, result.expires_in ? String(Date.now() + result.expires_in * 1000) : null)
    setUser(result.user)
    setSignOutReason(null)
    setStatus("authenticated")
  }, [])

  const logout = useCallback(async () => {
    try {
      await api.auth.logout()
    } catch {
      // The local session is cleared regardless; the token may already be invalid.
    }
    clearStoredSession()
    queryClient.clear()
    setUser(null)
    setSignOutReason(null)
    setStatus("unauthenticated")
  }, [queryClient])

  const value = useMemo(
    () => ({ status, user, signOutReason, login, logout, endSession }),
    [status, user, signOutReason, login, logout, endSession],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
