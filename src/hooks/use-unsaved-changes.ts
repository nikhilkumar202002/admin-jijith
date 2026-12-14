import { useCallback, useEffect, useRef } from "react"
import { useBlocker } from "react-router-dom"

/**
 * Warn before leaving a page with unsaved changes — in-app navigation (returns the
 * router blocker for a confirm dialog) and tab close/reload (native prompt).
 * Call `allowNavigation()` right before navigating away after a successful save.
 */
export function useUnsavedChanges(when: boolean) {
  const whenRef = useRef(when)
  useEffect(() => {
    whenRef.current = when
  }, [when])

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => whenRef.current && currentLocation.pathname !== nextLocation.pathname,
  )

  useEffect(() => {
    if (!when) return
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault()
    }
    window.addEventListener("beforeunload", handler)
    return () => window.removeEventListener("beforeunload", handler)
  }, [when])

  const allowNavigation = useCallback(() => {
    whenRef.current = false
  }, [])

  return { blocker, allowNavigation }
}
