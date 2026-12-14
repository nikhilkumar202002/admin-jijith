import { ExternalLink, FlaskConical, PanelLeft } from "lucide-react"

import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { useSidebar } from "@/components/layout/sidebar-context"
import { ThemeToggle } from "@/components/layout/theme-toggle"
import { UserMenu } from "@/components/layout/user-menu"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { env, IS_MOCK_API } from "@/config/env"
import { DESKTOP_QUERY, useMediaQuery } from "@/hooks/use-media-query"

export function AppHeader() {
  const { collapsed, toggleCollapsed, mobileOpen, setMobileOpen } = useSidebar()
  const isDesktop = useMediaQuery(DESKTOP_QUERY)

  const toggleLabel = isDesktop ? (collapsed ? "Expand sidebar" : "Collapse sidebar") : "Open navigation"

  return (
    <header className="sticky top-0 z-20 flex h-header items-center gap-3 border-b bg-card/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-card/80 lg:px-6">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => (isDesktop ? toggleCollapsed() : setMobileOpen(!mobileOpen))}
            aria-label={toggleLabel}
            aria-expanded={isDesktop ? !collapsed : mobileOpen}
            className="-ml-1.5"
          >
            <PanelLeft aria-hidden />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{toggleLabel}</TooltipContent>
      </Tooltip>
      <Separator orientation="vertical" className="h-5! self-center!" />
      <Breadcrumbs />

      <div className="ml-auto flex items-center gap-1 sm:gap-2">
        {IS_MOCK_API ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="hidden items-center gap-1.5 rounded-full border border-warning/30 bg-warning-muted px-2.5 py-1 text-caption font-medium text-warning-text sm:inline-flex">
                <FlaskConical className="size-3.5" aria-hidden />
                Mock data
              </span>
            </TooltipTrigger>
            <TooltipContent className="max-w-64">
              Development mode. Data and uploads are simulated in this browser tab and are never sent to the server.
            </TooltipContent>
          </Tooltip>
        ) : null}
        <Button variant="outline" size="sm" asChild className="hidden sm:inline-flex">
          <a href={env.websiteUrl} target="_blank" rel="noopener noreferrer">
            <ExternalLink aria-hidden />
            View Website
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </Button>
        <Button variant="ghost" size="icon" asChild className="sm:hidden">
          <a href={env.websiteUrl} target="_blank" rel="noopener noreferrer" aria-label="View website (opens in a new tab)">
            <ExternalLink aria-hidden />
          </a>
        </Button>
        <ThemeToggle />
        <UserMenu />
      </div>
    </header>
  )
}
