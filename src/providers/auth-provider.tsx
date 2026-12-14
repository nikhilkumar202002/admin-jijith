import { useQueryClient } from "@tanstack/react-query"
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react"
import { toast } from "sonner"

import { authApi } from "@/api/auth.api"
import { onSessionExpired, resetSessionExpiry } from "@/api/axios"
import { queryKeys } from "@/api/query-keys"
import { AuthContext, type AuthStatus, type SignOutReason } from "@/features/auth/auth-context"
import type { AdminUser, LoginPayload } from "@/types/auth.types"
import { toApiError } from "@/utils/api-error"
import { tokenStorage } from "@/utils/token-storage"

function initialStatus(): AuthStatus {
  if (!tokenStorage.get()) return "unauthenticated"
  if (tokenStorage.isExpired()) {
    tokenStorage.clear()
    return "unauthenticated"
  }
  return "loading"
}

/**
 * Bearer-token session for the single administrator (Laravel Sanctum).
 * There is no refresh-token endpoint: an expired token means signing in again.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [user, setUser] = useState<AdminUser | null>(null)
  const [status, setStatus] = useState<AuthStatus>(initialStatus)
  const [signOutReason, setSignOutReason] = useState<SignOutReason>(null)

  const clearSession = useCallback(() => {
    tokenStorage.clear()
    // Drop every cached response so another session never sees this one's data.
    void queryClient.cancelQueries()
    queryClient.clear()
    setUser(null)
  }, [queryClient])

  const endSession = useCallback(
    (reason: Exclude<SignOutReason, null>) => {
      clearSession()
      setSignOutReason(reason)
      setStatus("unauthenticated")
    },
    [clearSession],
  )

  // Restore a stored session: GET /admin/me validates the token.
  useEffect(() => {
    if (status !== "loading") return
    const controller = new AbortController()
    authApi
      .me(controller.signal)
      .then((me) => {
        if (controller.signal.aborted) return
        queryClient.setQueryData(queryKeys.auth.me, me)
        setUser(me)
        setStatus("authenticated")
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        const apiError = toApiError(error)
        if (apiError.kind === "unauthorized" || apiError.kind === "forbidden") {
          clearSession()
          setSignOutReason("expired")
          setStatus("unauthenticated")
        } else {
          // Server unreachable: keep the token and let the user retry.
          setStatus("error")
        }
      })
    return () => controller.abort()
  }, [status, queryClient, clearSession])

  // Any 401 on an authenticated request: the token expired or was revoked (reported once).
  useEffect(
    () =>
      onSessionExpired(() => {
        toast.error("Your session has expired", { id: "session-expired", description: "Please sign in again." })
        endSession("expired")
      }),
    [endSession],
  )

  // End the session proactively when the token's lifetime elapses.
  useEffect(() => {
    if (status !== "authenticated") return
    const expiresAt = tokenStorage.expiresAt()
    if (!expiresAt) return
    const timer = window.setTimeout(() => {
      toast.error("Your session has expired", { id: "session-expired", description: "Please sign in again." })
      endSession("expired")
    }, Math.max(0, Math.min(expiresAt - Date.now(), 2 ** 31 - 1)))
    return () => window.clearTimeout(timer)
  }, [status, endSession])

  const login = useCallback(
    async (payload: LoginPayload) => {
      const result = await authApi.login(payload)
      queryClient.clear()
      tokenStorage.set(result.token, result.expires_in || null)
      resetSessionExpiry()
      queryClient.setQueryData(queryKeys.auth.me, result.user)
      setUser(result.user)
      setSignOutReason(null)
      setStatus("authenticated")
    },
    [queryClient],
  )

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch (error) {
      const apiError = toApiError(error)
      // 401 means the token is already invalid — nothing left to revoke.
      if (apiError.kind !== "unauthorized") {
        toast.warning("Signed out on this device", {
          description: "The server couldn't confirm the sign-out. Your access token will expire on its own.",
        })
      }
    }
    clearSession()
    setSignOutReason(null)
    setStatus("unauthenticated")
  }, [clearSession])

  const retryRestore = useCallback(() => setStatus(tokenStorage.get() ? "loading" : "unauthenticated"), [])

  const value = useMemo(
    () => ({ status, user, signOutReason, login, logout, endSession, retryRestore }),
    [status, user, signOutReason, login, logout, endSession, retryRestore],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
