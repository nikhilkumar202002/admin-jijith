import { useEffect } from "react"
import { useLocation } from "react-router-dom"

import { ErrorState } from "@/components/shared/error-state"
import { LoadingState } from "@/components/shared/loading-state"
import { PageHeader } from "@/components/shared/page-header"
import { ContactCard } from "@/features/settings/components/contact-card"
import { ResumeCard } from "@/features/settings/components/resume-card"
import { useSiteSettings } from "@/features/settings/hooks"

export function SiteSettingsPage() {
  const { data, isPending, isError, refetch, isRefetching } = useSiteSettings()
  const { hash } = useLocation()

  // Support deep links such as /settings#resume from the dashboard.
  useEffect(() => {
    if (!data || !hash) return
    document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth", block: "start" })
  }, [data, hash])

  return (
    <>
      <PageHeader title="Site Settings" description="Manage the contact details and resume shown on your website." />
      {isError ? (
        <ErrorState description="We couldn't load your site settings." onRetry={() => void refetch()} retrying={isRefetching} />
      ) : isPending ? (
        <div className="space-y-6">
          <LoadingState variant="form" rows={2} label="Loading settings…" />
          <LoadingState variant="form" rows={1} />
        </div>
      ) : (
        <div className="max-w-4xl space-y-6">
          <ContactCard key={data.updated_at} settings={data} />
          <ResumeCard settings={data} />
        </div>
      )}
    </>
  )
}
