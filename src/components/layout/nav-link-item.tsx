import { NavLink, useLocation } from "react-router-dom"

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { NavItem } from "@/config/navigation"
import { cn } from "@/lib/utils"

interface NavLinkItemProps {
  item: NavItem
  collapsed?: boolean
  onNavigate?: () => void
}

export function NavLinkItem({ item, collapsed, onNavigate }: NavLinkItemProps) {
  const { pathname } = useLocation()
  const active = item.matchPrefix ? pathname === item.to || pathname.startsWith(`${item.to}/`) : pathname === item.to
  const Icon = item.icon

  const link = (
    <NavLink
      to={item.to}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group flex h-10 items-center gap-3 rounded-lg px-3 text-body font-medium transition-colors outline-none",
        "focus-visible:ring-3 focus-visible:ring-ring/40",
        collapsed && "justify-center px-0",
        active
          ? "bg-sidebar-active text-sidebar-active-foreground"
          : "text-sidebar-foreground hover:bg-sidebar-hover hover:text-foreground",
      )}
    >
      <Icon
        className={cn("size-[18px] shrink-0", active ? "text-sidebar-active-icon" : "text-muted-foreground group-hover:text-foreground")}
        aria-hidden
      />
      {collapsed ? <span className="sr-only">{item.label}</span> : <span className="truncate">{item.label}</span>}
    </NavLink>
  )

  if (!collapsed) return link
  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right" sideOffset={10}>
        {item.label}
      </TooltipContent>
    </Tooltip>
  )
}
