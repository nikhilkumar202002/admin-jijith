import { SidebarContent } from "@/components/layout/sidebar-content"
import { cn } from "@/lib/utils"

/** Persistent rail/sidebar for tablet and desktop (hidden on mobile, which uses the drawer). */
export function AppSidebar({ collapsed }: { collapsed: boolean }) {
  return (
    <aside
      aria-label="Sidebar"
      className={cn(
        "fixed inset-y-0 left-0 z-30 hidden border-r border-sidebar-border bg-sidebar transition-[width] duration-200 ease-out md:block",
        collapsed ? "w-sidebar-collapsed" : "w-sidebar",
      )}
    >
      <SidebarContent collapsed={collapsed} />
    </aside>
  )
}
