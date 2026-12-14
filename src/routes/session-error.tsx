import { WifiOff } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useAuth } from "@/features/auth/auth-context"

/** A stored session exists but could not be verified because the API was unreachable. */
export function SessionError() {
  const { retryRestore, logout } = useAuth()
  return (
    <div role="alert" className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background px-4 text-center">
      <div className="flex size-12 items-center justify-center rounded-full border bg-card">
        <WifiOff className="size-5 text-muted-foreground" aria-hidden />
      </div>
      <div className="max-w-sm space-y-1">
        <h1 className="text-section-title font-semibold">Can't reach the server</h1>
        <p className="text-body text-muted-foreground">We couldn't verify your session. Check your connection and try again.</p>
      </div>
      <div className="flex gap-2">
        <Button onClick={retryRestore}>Try again</Button>
        <Button variant="outline" onClick={() => void logout()}>
          Sign out
        </Button>
      </div>
    </div>
  )
}
