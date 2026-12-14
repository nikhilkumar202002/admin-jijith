import { ArrowLeft, Compass } from "lucide-react"
import { Link } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { ROUTES } from "@/config/routes"

export function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <div className="flex size-12 items-center justify-center rounded-full border bg-card">
        <Compass className="size-5 text-muted-foreground" aria-hidden />
      </div>
      <div className="space-y-1">
        <p className="text-caption font-semibold tracking-wide text-muted-foreground uppercase">Error 404</p>
        <h1 className="text-page-title font-semibold">Page not found</h1>
        <p className="max-w-sm text-body text-muted-foreground">The page you're looking for doesn't exist or may have been moved.</p>
      </div>
      <Button asChild>
        <Link to={ROUTES.dashboard}>
          <ArrowLeft aria-hidden />
          Back to dashboard
        </Link>
      </Button>
    </div>
  )
}
