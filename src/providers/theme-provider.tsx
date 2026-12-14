import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react"

import { useMediaQuery } from "@/hooks/use-media-query"
import { readStorage, storageKeys, writeStorage } from "@/lib/storage"
import { ThemeContext, type ThemePreference } from "@/providers/theme-context"

function readPreference(): ThemePreference {
  const stored = readStorage(storageKeys.theme)
  return stored === "dark" || stored === "system" || stored === "light" ? stored : "light"
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemePreference>(readPreference)
  const prefersDark = useMediaQuery("(prefers-color-scheme: dark)")
  const resolvedTheme = theme === "system" ? (prefersDark ? "dark" : "light") : theme

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle("dark", resolvedTheme === "dark")
    root.style.colorScheme = resolvedTheme
  }, [resolvedTheme])

  const setTheme = useCallback((next: ThemePreference) => {
    setThemeState(next)
    writeStorage(storageKeys.theme, next)
  }, [])

  const value = useMemo(() => ({ theme, resolvedTheme, setTheme }), [theme, resolvedTheme, setTheme])

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
