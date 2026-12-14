import { createContext, useContext } from "react"

import type { AdminUser, LoginPayload } from "@/types/auth.types"

/** "error" = a stored session could not be checked (server unreachable). */
export type AuthStatus = "loading" | "authenticated" | "unauthenticated" | "error"

/** Why the user was signed out; shown on the login page. */
export type SignOutReason = "expired" | "password-changed" | null

export interface AuthContextValue {
  status: AuthStatus
  user: AdminUser | null
  signOutReason: SignOutReason
  login: (payload: LoginPayload) => Promise<void>
  logout: () => Promise<void>
  /** Clear the local session without calling the API (token already revoked/expired). */
  endSession: (reason: Exclude<SignOutReason, null>) => void
  /** Retry restoring a stored session after a network failure. */
  retryRestore: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error("useAuth must be used within AuthProvider")
  return context
}
