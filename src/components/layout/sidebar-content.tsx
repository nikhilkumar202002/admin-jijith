import { ExternalLink, LogOut } from "lucide-react"

import { NavLinkItem } from "@/components/layout/nav-link-item"
import { Wordmark } from "@/components/layout/wordmark"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { env } from "@/config/env"
import { NAV_GROUPS } from "@/config/navigation"
import { useAuth } from "@/features/auth/auth-context"
import { initials } from "@/utils/formatters"
import { cn } from "@/lib/utils"

interface SidebarContentProps {
  collapsed?: boolean
  onNavigate?: () => void
}

/** Sidebar body shared by the desktop sidebar and the mobile drawer. */
export function SidebarContent({ collapsed = false, onNavigate }: SidebarContentProps) {
  const { user, logout } = useAuth()

  const websiteLink = (
    <a
      href={env.websiteUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "group flex h-10 items-center gap-3 rounded-lg px-3 text-body font-medium text-sidebar-foreground transition-colors outline-none hover:bg-sidebar-hover hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40",
        collapsed && "justify-center px-0",
      )}
    >
      <ExternalLink className="size-[18px] shrink-0 text-muted-foreground group-hover:text-foreground" aria-hidden />
      {collapsed ? <span className="sr-only">View Website (opens in a new tab)</span> : (
        <>
          <span className="truncate">View Website</span>
          <span className="sr-only">(opens in a new tab)</span>
        </>
      )}
    </a>
  )

  return (
    <div className="flex h-full flex-col">
      <div className={cn("flex h-header shrink-0 items-center border-b border-sidebar-border", collapsed ? "justify-center px-2" : "px-5")}>
        <Wordmark collapsed={collapsed} />
      </div>

      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="mb-5">
            {collapsed ? (
              <div className="mx-auto mb-2 h-px w-6 bg-sidebar-border" aria-hidden />
            ) : (
              <p className="mb-2 px-3 text-caption font-medium tracking-wide text-muted-foreground uppercase">{group.label}</p>
            )}
            <ul className="space-y-1">
              {group.items.map((item) => (
                <li key={item.to}>
                  <NavLinkItem item={item} collapsed={collapsed} onNavigate={onNavigate} />
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div className={cn("border-t border-sidebar-border pt-4", collapsed && "mx-1")}>
          {collapsed ? (
            <Tooltip>
              <TooltipTrigger asChild>{websiteLink}</TooltipTrigger>
              <TooltipContent side="right" sideOffset={10}>
                View Website
              </TooltipContent>
            </Tooltip>
          ) : (
            websiteLink
          )}
        </div>
      </nav>

      <div className={cn("shrink-0 border-t border-sidebar-border p-3", collapsed && "flex flex-col items-center gap-2")}>
        <div className={cn("flex items-center gap-3", !collapsed && "rounded-lg p-1.5")}>
          <Avatar className="size-9 shrink-0">
            <AvatarFallback className="bg-primary text-[13px] font-semibold text-primary-foreground">{initials(user?.name)}</AvatarFallback>
          </Avatar>
          {!collapsed ? (
            <>
              <div className="min-w-0 flex-1">
                <p className="truncate text-body font-medium">{user?.name ?? "Administrator"}</p>
                <p className="truncate text-caption text-muted-foreground">{user?.email}</p>
              </div>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon-sm" onClick={() => void logout()} aria-label="Log out">
                    <LogOut aria-hidden />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Log out</TooltipContent>
              </Tooltip>
            </>
          ) : null}
        </div>
        {collapsed ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" onClick={() => void logout()} aria-label="Log out">
                <LogOut aria-hidden />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right" sideOffset={10}>
              Log out
            </TooltipContent>
          </Tooltip>
        ) : null}
      </div>
    </div>
  )
}
