import { Navigate, Outlet, useLocation } from "react-router-dom"

import { ROUTES } from "@/config/routes"
import { useAuth } from "@/features/auth/auth-context"
import { AppShellSkeleton } from "@/routes/app-shell-skeleton"
import { SessionError } from "@/routes/session-error"

/** Only reachable when signed out; signed-in users continue to where they were going. */
export function GuestRoute() {
  const { status } = useAuth()
  const location = useLocation()
  if (status === "loading") return <AppShellSkeleton />
  if (status === "error") return <SessionError />
  if (status === "authenticated") {
    const from = (location.state as { from?: string } | null)?.from
    const safe = from && from.startsWith("/") && !from.startsWith("//") && !from.startsWith(ROUTES.login) ? from : ROUTES.dashboard
    return <Navigate to={safe} replace />
  }
  return <Outlet />
}
