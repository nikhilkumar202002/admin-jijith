import {
  CheckCircle2,
  Clapperboard,
  CircleDashed,
  Eye,
  FileText,
  HardDrive,
  Layers,
  Mail,
  Phone,
  Plus,
  Star,
  Upload,
  XCircle,
  type LucideIcon,
} from "lucide-react"
import { useState } from "react"
import { Link } from "react-router-dom"

import type { DashboardVideo } from "@/types"
import { EmptyState } from "@/components/shared/empty-state"
import { ErrorState } from "@/components/shared/error-state"
import { LoadingState } from "@/components/shared/loading-state"
import { PageHeader } from "@/components/shared/page-header"
import { StatCard } from "@/components/shared/stat-card"
import { StatusBadge } from "@/components/shared/status-badge"
import { featuredStatus } from "@/lib/video-status"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ROUTES } from "@/config/routes"
import { useAuth } from "@/features/auth/auth-context"
import { useDashboard } from "@/features/dashboard/hooks"
import { VideoPreviewDialog } from "@/features/portfolio/components/video-preview-dialog"
import { coverUrl } from "@/features/portfolio/media"
import { VideoThumbnail } from "@/features/portfolio/components/video-thumbnail"
import { formatBytes, formatDate, pluralize } from "@/utils/formatters"

function greeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return "Good morning"
  if (hour < 18) return "Good afternoon"
  return "Good evening"
}

const QUICK_ACTIONS: Array<{ label: string; description: string; to: string; icon: LucideIcon }> = [
  { label: "Add Service", description: "Create a new service", to: ROUTES.serviceCreate, icon: Plus },
  { label: "Upload Videos", description: "Add work to your portfolio", to: `${ROUTES.portfolio}?upload=1`, icon: Upload },
  { label: "Update Contact Details", description: "Phone and email", to: ROUTES.settings, icon: Phone },
  { label: "Manage Resume", description: "Upload or replace your CV", to: `${ROUTES.settings}#resume`, icon: FileText },
]

export function DashboardPage() {
  const { user } = useAuth()
  const { data, isPending, isError, refetch, isRefetching } = useDashboard()
  const [preview, setPreview] = useState<DashboardVideo | null>(null)
  const firstName = (data?.user.name ?? user?.name ?? "").split(" ")[0]

  return (
    <>
      <PageHeader
        title={`${greeting()}${firstName ? `, ${firstName}` : ""}`}
        description="Here's an overview of your portfolio website."
        actions={
          <Button variant="brand" asChild>
            <Link to={`${ROUTES.portfolio}?upload=1`}>
              <Upload aria-hidden />
              Upload Videos
            </Link>
          </Button>
        }
      />

      {isError ? (
        <ErrorState description="We couldn't load your dashboard overview." onRetry={() => void refetch()} retrying={isRefetching} />
      ) : (
        <div className="space-y-6">
          <section aria-labelledby="stats-heading">
            <h2 id="stats-heading" className="sr-only">
              Statistics
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <StatCard label="Total Services" value={data?.services.total ?? 0} icon={Layers} loading={isPending} hint={data ? `${data.services.inactive} inactive` : undefined} />
              <StatCard label="Active Services" value={data?.services.active ?? 0} icon={CheckCircle2} loading={isPending} hint="Visible on your website" />
              <StatCard label="Total Portfolio Videos" value={data?.portfolio.total ?? 0} icon={Clapperboard} loading={isPending} hint={data ? `${formatBytes(data.storage.total_video_size_bytes)} recorded` : undefined} />
              <StatCard label="Published Videos" value={data?.portfolio.published ?? 0} icon={Eye} loading={isPending} hint="Shown on the portfolio page" />
              <StatCard
                label="Featured Published Videos"
                value={data?.portfolio.featured_published ?? 0}
                icon={Star}
                highlight
                loading={isPending}
                hint={
                  data && data.portfolio.featured_unpublished > 0
                    ? `${pluralize(data.portfolio.featured_unpublished, "featured draft")} not on the homepage`
                    : "Shown on the homepage"
                }
              />
              <StatCard label="Draft Videos" value={data?.portfolio.unpublished ?? 0} icon={CircleDashed} loading={isPending} hint="Hidden from your website" />
            </div>
          </section>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader className="border-b">
                <CardTitle>Recent portfolio uploads</CardTitle>
                <CardDescription>Your latest videos, newest first.</CardDescription>
                <CardAction>
                  <Button variant="outline" size="sm" asChild>
                    <Link to={ROUTES.portfolio}>View all</Link>
                  </Button>
                </CardAction>
              </CardHeader>
              <CardContent>
                {isPending ? (
                  <LoadingState variant="list" rows={4} />
                ) : data.recent_videos.length === 0 ? (
                  <EmptyState
                    compact
                    icon={Clapperboard}
                    title="No videos yet"
                    description="Upload your first videos to start building your portfolio."
                    className="border-0"
                    action={
                      <Button variant="brand" size="sm" asChild>
                        <Link to={`${ROUTES.portfolio}?upload=1`}>
                          <Upload aria-hidden />
                          Upload Videos
                        </Link>
                      </Button>
                    }
                  />
                ) : (
                  <ul className="-my-2 divide-y">
                    {data.recent_videos.map((video) => {
                      const featured = featuredStatus(video)
                      return (
                        <li key={video.id} className="flex items-center gap-3 py-3 sm:gap-4">
                          <button
                            type="button"
                            onClick={() => setPreview(video)}
                            className="group w-24 shrink-0 overflow-hidden rounded-lg border outline-none focus-visible:ring-3 focus-visible:ring-ring/40 sm:w-28"
                            aria-label={`Preview ${video.title}`}
                          >
                            <VideoThumbnail src={coverUrl(video)} title={video.title} size="sm" mediaType={video.media_type} />
                          </button>
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <p className="truncate text-body font-medium">{video.title}</p>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <StatusBadge status={video.is_published ? "published" : "draft"} />
                              {featured ? <StatusBadge status={featured} /> : null}
                              <span className="text-caption text-muted-foreground">
                                <span className="sr-only">Uploaded </span>
                                {formatDate(video.created_at)}
                              </span>
                            </div>
                          </div>
                          <Button variant="ghost" size="sm" onClick={() => setPreview(video)} className="hidden sm:inline-flex">
                            <Eye aria-hidden />
                            Preview
                          </Button>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </CardContent>
            </Card>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Quick actions</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-1">
                  {QUICK_ACTIONS.map(({ label, description, to, icon: Icon }) => (
                    <Link
                      key={label}
                      to={to}
                      className="group flex items-center gap-3 rounded-lg border p-3 transition-colors outline-none hover:border-foreground/20 hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/40"
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground transition-colors group-hover:bg-brand group-hover:text-brand-foreground">
                        <Icon className="size-4" aria-hidden />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-body font-medium">{label}</span>
                        <span className="block truncate text-caption text-muted-foreground">{description}</span>
                      </span>
                    </Link>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Website configuration</CardTitle>
                  <CardDescription>Details your public website depends on.</CardDescription>
                </CardHeader>
                <CardContent>
                  {isPending ? (
                    <div className="space-y-3">
                      {[0, 1, 2].map((i) => (
                        <Skeleton key={i} className="h-9 w-full" />
                      ))}
                    </div>
                  ) : (
                    <ul className="space-y-1">
                      <ConfigRow icon={Phone} label="Mobile number" ok={data.settings.phone_configured} to={ROUTES.settings} />
                      <ConfigRow icon={Mail} label="Email" ok={data.settings.email_configured} to={ROUTES.settings} />
                      <ConfigRow icon={FileText} label="Resume" ok={data.settings.cv_available} okLabel="Available" to={`${ROUTES.settings}#resume`} />
                    </ul>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Video storage</CardTitle>
                  <CardDescription>Recorded size of uploaded portfolio videos.</CardDescription>
                </CardHeader>
                <CardContent>
                  {isPending ? (
                    <Skeleton className="h-16 w-full" />
                  ) : (
                    <div className="flex items-center gap-4">
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted">
                        <HardDrive className="size-5 text-muted-foreground" aria-hidden />
                      </span>
                      <dl className="grid flex-1 grid-cols-2 gap-3">
                        <div>
                          <dt className="text-caption text-muted-foreground">Total</dt>
                          <dd className="text-section-title font-semibold tabular-nums">{formatBytes(data.storage.total_video_size_bytes)}</dd>
                        </div>
                        <div>
                          <dt className="text-caption text-muted-foreground">Average per video</dt>
                          <dd className="text-section-title font-semibold tabular-nums">
                            {data.portfolio.total ? formatBytes(data.storage.total_video_size_bytes / data.portfolio.total) : "—"}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      )}

      <VideoPreviewDialog video={preview} onOpenChange={(open) => !open && setPreview(null)} />
    </>
  )
}

function ConfigRow({ icon: Icon, label, ok, okLabel = "Configured", to }: { icon: LucideIcon; label: string; ok: boolean; okLabel?: string; to: string }) {
  return (
    <li className="flex items-center gap-3 rounded-lg px-1 py-2">
      <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      <span className="flex-1 text-body">{label}</span>
      {ok ? (
        <span className="inline-flex items-center gap-1 text-meta font-medium text-success-text">
          <CheckCircle2 className="size-4" aria-hidden />
          {okLabel}
        </span>
      ) : (
        <span className="inline-flex items-center gap-2">
          <span className="inline-flex items-center gap-1 text-meta font-medium text-warning-text">
            <XCircle className="size-4" aria-hidden />
            Not set
          </span>
          <Link to={to} className="text-meta font-medium underline underline-offset-4 hover:text-foreground">
            Set up<span className="sr-only"> {label.toLowerCase()}</span>
          </Link>
        </span>
      )}
    </li>
  )
}
