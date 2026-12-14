import { RouterProvider } from "react-router-dom"

import { envErrors } from "@/config/env"
import { AppProviders } from "@/providers/app-providers"
import { router } from "@/routes/app-routes"

function ConfigError() {
  return (
    <div role="alert" className="flex min-h-dvh items-center justify-center bg-background p-6">
      <div className="max-w-lg space-y-3 rounded-xl border bg-card p-6">
        <h1 className="text-section-title font-semibold">Configuration error</h1>
        <p className="text-body text-muted-foreground">This build of the CMS is misconfigured:</p>
        <ul className="list-disc space-y-1 pl-5 text-body">
          {envErrors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export default function App() {
  if (envErrors.length > 0) return <ConfigError />
  return (
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  )
}
