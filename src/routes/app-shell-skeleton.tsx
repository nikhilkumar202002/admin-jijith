import { Skeleton } from "@/components/ui/skeleton"

/** Lightweight shell placeholder while the session is restored. */
export function AppShellSkeleton() {
  return (
    <div role="status" aria-live="polite" className="flex min-h-dvh">
      <span className="sr-only">Loading your workspace…</span>
      <div className="hidden w-sidebar-collapsed shrink-0 border-r bg-sidebar md:block lg:w-sidebar">
        <div className="flex h-header items-center gap-3 border-b px-5">
          <Skeleton className="size-9 rounded-lg" />
          <Skeleton className="hidden h-4 w-24 lg:block" />
        </div>
        <div className="space-y-2 p-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full rounded-lg" />
          ))}
        </div>
      </div>
      <div className="flex-1">
        <div className="flex h-header items-center gap-3 border-b bg-card px-6">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="ml-auto size-8 rounded-full" />
        </div>
        <div className="space-y-4 p-6">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
      </div>
    </div>
  )
}
