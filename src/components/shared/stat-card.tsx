import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

interface StatCardProps {
  label: string
  value: ReactNode
  icon: LucideIcon
  hint?: ReactNode
  highlight?: boolean
  loading?: boolean
  className?: string
}

export function StatCard({ label, value, icon: Icon, hint, highlight, loading, className }: StatCardProps) {
  return (
    <div className={cn("flex flex-col gap-3 rounded-xl border bg-card p-5 shadow-card", className)}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-meta font-medium text-muted-foreground">{label}</p>
        <span
          className={cn(
            "flex size-8 items-center justify-center rounded-lg border",
            highlight ? "border-transparent bg-brand text-brand-foreground" : "bg-muted text-muted-foreground",
          )}
        >
          <Icon className="size-4" aria-hidden />
        </span>
      </div>
      {loading ? (
        <Skeleton className="h-8 w-16" />
      ) : (
        <p className="text-[1.75rem] leading-8 font-semibold tracking-tight tabular-nums">{value}</p>
      )}
      {hint ? <p className="text-caption text-muted-foreground">{hint}</p> : null}
    </div>
  )
}
