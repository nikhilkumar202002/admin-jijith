import { createContext, useContext } from "react"

export interface SidebarContextValue {
  /** User preference for the desktop sidebar (persisted). */
  collapsed: boolean
  toggleCollapsed: () => void
  /** Mobile/tablet navigation drawer. */
  mobileOpen: boolean
  setMobileOpen: (open: boolean) => void
}

export const SidebarContext = createContext<SidebarContextValue | null>(null)

export function useSidebar(): SidebarContextValue {
  const context = useContext(SidebarContext)
  if (!context) throw new Error("useSidebar must be used within AdminLayout")
  return context
}
