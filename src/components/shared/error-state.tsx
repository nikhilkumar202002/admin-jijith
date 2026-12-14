import { AlertTriangle, RotateCw } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface ErrorStateProps {
  title?: string
  description?: string
  onRetry?: () => void
  retrying?: boolean
  className?: string
}

export function ErrorState({
  title = "Something went wrong",
  description = "We couldn't load this content. Check your connection and try again.",
  onRetry,
  retrying,
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn("flex flex-col items-center justify-center gap-3 rounded-xl border bg-card px-6 py-14 text-center", className)}
    >
      <div className="flex size-11 items-center justify-center rounded-full bg-destructive-muted">
        <AlertTriangle className="size-5 text-destructive-text" aria-hidden />
      </div>
      <div className="max-w-sm space-y-1">
        <h3 className="text-card-title font-semibold">{title}</h3>
        <p className="text-body text-muted-foreground">{description}</p>
      </div>
      {onRetry ? (
        <Button variant="outline" onClick={onRetry} disabled={retrying}>
          <RotateCw className={cn(retrying && "animate-spin")} aria-hidden />
          Try again
        </Button>
      ) : null}
    </div>
  )
}
