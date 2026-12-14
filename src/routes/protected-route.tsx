import { Navigate, Outlet, useLocation } from "react-router-dom"

import { ROUTES } from "@/config/routes"
import { useAuth } from "@/features/auth/auth-context"
import { AppShellSkeleton } from "@/routes/app-shell-skeleton"
import { SessionError } from "@/routes/session-error"

/** Renders children only for an authenticated administrator; otherwise redirects to /login. */
export function ProtectedRoute() {
  const { status } = useAuth()
  const location = useLocation()

  if (status === "loading") return <AppShellSkeleton />
  if (status === "error") return <SessionError />
  if (status === "unauthenticated") {
    return <Navigate to={ROUTES.login} replace state={{ from: location.pathname + location.search + location.hash }} />
  }
  return <Outlet />
}

/** `/` → dashboard or login depending on the session. */
export function RootRedirect() {
  const { status } = useAuth()
  if (status === "loading") return <AppShellSkeleton />
  if (status === "error") return <SessionError />
  return <Navigate to={status === "authenticated" ? ROUTES.dashboard : ROUTES.login} replace />
}
