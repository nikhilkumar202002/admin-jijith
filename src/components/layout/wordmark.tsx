import { cn } from "@/lib/utils"

/** "JIJITH." wordmark. The lime full stop is the brand accent. */
export function Wordmark({ collapsed, className }: { collapsed?: boolean; className?: string }) {
  return (
    <div className={cn("flex min-w-0 items-center gap-2.5", className)}>
      <span
        aria-hidden
        className="relative flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#18181b] text-[15px] font-bold text-white ring-1 ring-white/10"
      >
        J<span className="ml-px inline-block size-1.5 translate-y-1 rounded-full bg-brand" />
      </span>
      {!collapsed ? (
        <span className="min-w-0 leading-none">
          <span className="block text-[17px] font-bold tracking-[0.08em] text-foreground">
            JIJITH
            <span className="ml-0.5 inline-block size-[7px] rounded-full bg-brand ring-1 ring-black/20 dark:ring-0" aria-hidden />
          </span>
          <span className="mt-1 block text-caption font-medium text-muted-foreground">Portfolio CMS</span>
        </span>
      ) : null}
      <span className="sr-only">JIJITH. Portfolio CMS</span>
    </div>
  )
}
