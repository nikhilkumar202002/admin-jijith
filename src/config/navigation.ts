import { Clapperboard, LayoutDashboard, Layers, Settings2, Tags, UserCog, type LucideIcon } from "lucide-react"

import { ROUTES } from "@/config/routes"

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
  /** Match nested routes (e.g. /services/create highlights Services). */
  matchPrefix?: boolean
}

export interface NavGroup {
  label: string
  items: NavItem[]
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Workspace",
    items: [
      { label: "Dashboard", to: ROUTES.dashboard, icon: LayoutDashboard },
      { label: "Services", to: ROUTES.services, icon: Layers, matchPrefix: true },
      { label: "Portfolio", to: ROUTES.portfolio, icon: Clapperboard },
      { label: "Categories", to: ROUTES.portfolioCategories, icon: Tags },
    ],
  },
  {
    label: "Preferences",
    items: [
      { label: "Site Settings", to: ROUTES.settings, icon: Settings2 },
      { label: "Account Settings", to: ROUTES.account, icon: UserCog },
    ],
  },
]
