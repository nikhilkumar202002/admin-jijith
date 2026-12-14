import { useEffect } from "react"
import { useBlocker } from "react-router-dom"

/**
 * Warn before leaving a page with unsaved changes — both in-app navigation
 * (returns the router blocker for a confirm dialog) and tab close/reload.
 */
export function useUnsavedChanges(when: boolean) {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => when && currentLocation.pathname !== nextLocation.pathname,
  )

  useEffect(() => {
    if (!when) return
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault()
    }
    window.addEventListener("beforeunload", handler)
    return () => window.removeEventListener("beforeunload", handler)
  }, [when])

  return blocker
}
