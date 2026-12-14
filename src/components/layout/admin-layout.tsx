import { useCallback, useEffect, useMemo, useState } from "react"
import { Outlet, useLocation } from "react-router-dom"

import { AppHeader } from "@/components/layout/app-header"
import { AppSidebar } from "@/components/layout/app-sidebar"
import { MobileNav } from "@/components/layout/mobile-nav"
import { SidebarContext } from "@/components/layout/sidebar-context"
import { RouteErrorBoundary } from "@/components/shared/error-boundary"
import { DESKTOP_QUERY, useMediaQuery } from "@/hooks/use-media-query"
import { readStorage, storageKeys, writeStorage } from "@/lib/storage"
import { cn } from "@/lib/utils"

export function AdminLayout() {
  const isDesktop = useMediaQuery(DESKTOP_QUERY)
  const [collapsedPreference, setCollapsedPreference] = useState(() => readStorage(storageKeys.sidebarCollapsed) === "true")
  const [mobileOpen, setMobileOpen] = useState(false)
  const { pathname } = useLocation()

  // Tablets always show the compact rail; the preference applies on desktop.
  const collapsed = isDesktop ? collapsedPreference : true

  const toggleCollapsed = useCallback(() => {
    setCollapsedPreference((prev) => {
      writeStorage(storageKeys.sidebarCollapsed, String(!prev))
      return !prev
    })
  }, [])

  // Move focus to the main region and scroll to top on route change (screen-reader friendly).
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname])

  const value = useMemo(
    () => ({ collapsed: collapsedPreference, toggleCollapsed, mobileOpen, setMobileOpen }),
    [collapsedPreference, toggleCollapsed, mobileOpen],
  )

  return (
    <SidebarContext.Provider value={value}>
      <a
        href="#main-content"
        className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <AppSidebar collapsed={collapsed} />
      <MobileNav />
      <div className={cn("flex min-h-dvh flex-col transition-[padding] duration-200 ease-out md:pl-sidebar-collapsed", !collapsed && "lg:pl-sidebar")}>
        <AppHeader />
        <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1440px] flex-1 p-4 outline-none lg:p-6">
          <RouteErrorBoundary resetKey={pathname}>
            <Outlet />
          </RouteErrorBoundary>
        </main>
      </div>
    </SidebarContext.Provider>
  )
}
