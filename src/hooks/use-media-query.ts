import { useSyncExternalStore } from "react"

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(query)
      media.addEventListener("change", onChange)
      return () => media.removeEventListener("change", onChange)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}

/** ≥1024px: persistent sidebar that the user can collapse. */
export const DESKTOP_QUERY = "(min-width: 1024px)"
/** ≥768px: sidebar rail visible (collapsed on tablets). */
export const TABLET_QUERY = "(min-width: 768px)"
