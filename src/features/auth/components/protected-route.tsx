import { Navigate, Outlet, useLocation } from "react-router-dom"

import { AppShellSkeleton } from "@/features/auth/components/app-shell-skeleton"
import { useAuth } from "@/features/auth/auth-context"
import { ROUTES } from "@/config/routes"

/** Only renders children for an authenticated administrator; otherwise redirects to /login. */
export function ProtectedRoute() {
  const { status } = useAuth()
  const location = useLocation()

  if (status === "loading") return <AppShellSkeleton />
  if (status === "unauthenticated") {
    return <Navigate to={ROUTES.login} replace state={{ from: location.pathname + location.search + location.hash }} />
  }
  return <Outlet />
}

/** Login page guard: signed-in users go straight to the dashboard. */
export function GuestRoute() {
  const { status } = useAuth()
  if (status === "loading") return <AppShellSkeleton />
  if (status === "authenticated") return <Navigate to={ROUTES.dashboard} replace />
  return <Outlet />
}

/** `/` → dashboard or login depending on the session. */
export function RootRedirect() {
  const { status } = useAuth()
  if (status === "loading") return <AppShellSkeleton />
  return <Navigate to={status === "authenticated" ? ROUTES.dashboard : ROUTES.login} replace />
}
