import { createContext, useContext } from "react"

import type { AdminUser, LoginPayload } from "@/api/types"

export type AuthStatus = "loading" | "authenticated" | "unauthenticated"

/** Why the user was signed out; shown on the login page. */
export type SignOutReason = "expired" | "password-changed" | null

export interface AuthContextValue {
  status: AuthStatus
  user: AdminUser | null
  signOutReason: SignOutReason
  login: (payload: LoginPayload) => Promise<void>
  logout: () => Promise<void>
  /** Clear the local session without calling the API (tokens already revoked/expired). */
  endSession: (reason: Exclude<SignOutReason, null>) => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error("useAuth must be used within AuthProvider")
  return context
}
