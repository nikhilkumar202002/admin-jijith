import { lazy, Suspense, type ComponentType } from "react"
import { createBrowserRouter, Navigate } from "react-router-dom"

import { AdminLayout } from "@/components/layout/admin-layout"
import type { RouteHandle } from "@/components/layout/breadcrumbs"
import { ROUTES } from "@/config/routes"
import { GuestRoute } from "@/routes/guest-route"
import { ProtectedRoute, RootRedirect } from "@/routes/protected-route"
import { LoginPage } from "@/features/auth/pages/login-page"
import { NotFoundPage } from "@/pages/not-found-page"
import { PageFallback } from "@/routes/page-fallback"

/** Code-split page: renders the lazily loaded component inside a skeleton Suspense boundary. */
function page(loader: () => Promise<ComponentType>) {
  const Component = lazy(() => loader().then((component) => ({ default: component })))
  return (
    <Suspense fallback={<PageFallback />}>
      <Component />
    </Suspense>
  )
}

const crumb = (label: string): RouteHandle => ({ crumb: label })

export const router = createBrowserRouter([
  { path: ROUTES.root, element: <RootRedirect /> },
  {
    element: <GuestRoute />,
    children: [{ path: ROUTES.login, element: <LoginPage /> }],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          {
            path: ROUTES.dashboard,
            handle: crumb("Dashboard"),
            element: page(() => import("@/features/dashboard/pages/dashboard-page").then((m) => m.DashboardPage)),
          },
          {
            path: ROUTES.services,
            handle: crumb("Services"),
            children: [
              { index: true, element: page(() => import("@/features/services/pages/services-page").then((m) => m.ServicesPage)) },
              {
                path: "create",
                handle: crumb("Add Service"),
                element: page(() => import("@/features/services/pages/service-form-page").then((m) => m.ServiceCreatePage)),
              },
              {
                path: ":id/edit",
                handle: crumb("Edit Service"),
                element: page(() => import("@/features/services/pages/service-form-page").then((m) => m.ServiceEditPage)),
              },
              { path: "*", element: <Navigate to={ROUTES.services} replace /> },
            ],
          },
          {
            path: ROUTES.portfolio,
            handle: crumb("Portfolio"),
            children: [
              { index: true, element: page(() => import("@/features/portfolio/pages/portfolio-page").then((m) => m.PortfolioPage)) },
              {
                path: "categories",
                handle: crumb("Categories"),
                element: page(() => import("@/features/portfolio/pages/portfolio-categories-page").then((m) => m.PortfolioCategoriesPage)),
              },
              { path: "*", element: <Navigate to={ROUTES.portfolio} replace /> },
            ],
          },
          {
            path: ROUTES.settings,
            handle: crumb("Site Settings"),
            element: page(() => import("@/features/settings/pages/site-settings-page").then((m) => m.SiteSettingsPage)),
          },
          {
            path: ROUTES.account,
            handle: crumb("Account Settings"),
            element: page(() => import("@/features/account/pages/account-page").then((m) => m.AccountPage)),
          },
          { path: "*", handle: crumb("Not found"), element: <NotFoundPage /> },
        ],
      },
    ],
  },
])
