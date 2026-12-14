import { SidebarContent } from "@/components/layout/sidebar-content"
import { useSidebar } from "@/components/layout/sidebar-context"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"

/** Navigation drawer for mobile and tablet. */
export function MobileNav() {
  const { mobileOpen, setMobileOpen } = useSidebar()
  return (
    <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
      <SheetContent side="left" className="w-[280px] max-w-[85vw] gap-0 bg-sidebar p-0 sm:max-w-[280px]">
        <SheetTitle className="sr-only">Navigation</SheetTitle>
        <SheetDescription className="sr-only">Main navigation for the Portfolio CMS</SheetDescription>
        <SidebarContent onNavigate={() => setMobileOpen(false)} />
      </SheetContent>
    </Sheet>
  )
}
