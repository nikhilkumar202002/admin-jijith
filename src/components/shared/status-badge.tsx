import { CheckCircle2, CircleDashed, CircleOff, Eye, EyeOff, Star } from "lucide-react"
import type { LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

export type StatusKind = "active" | "inactive" | "published" | "draft" | "featured" | "featured-hidden" | "on-homepage"

const CONFIG: Record<StatusKind, { label: string; icon: LucideIcon; className: string; title?: string }> = {
  active: { label: "Active", icon: CheckCircle2, className: "bg-success-muted text-success-text border-success/20" },
  inactive: { label: "Inactive", icon: CircleOff, className: "bg-muted text-muted-foreground border-border" },
  published: { label: "Published", icon: Eye, className: "bg-success-muted text-success-text border-success/20" },
  draft: { label: "Draft", icon: CircleDashed, className: "bg-muted text-muted-foreground border-border" },
  featured: {
    label: "Featured",
    icon: Star,
    className: "bg-brand text-brand-foreground border-[color-mix(in_oklab,var(--brand),black_12%)]",
    title: "Featured and published — shown on the homepage",
  },
  "on-homepage": {
    label: "On homepage",
    icon: Star,
    className: "bg-brand text-brand-foreground border-[color-mix(in_oklab,var(--brand),black_12%)]",
  },
  "featured-hidden": {
    label: "Featured · Draft",
    icon: EyeOff,
    className: "bg-warning-muted text-warning-text border-warning/25",
    title: "Featured, but not published — hidden from the homepage until published",
  },
}

interface StatusBadgeProps {
  status: StatusKind
  className?: string
  label?: string
}

/** Status is always conveyed by icon + text, never by colour alone. */
export function StatusBadge({ status, className, label }: StatusBadgeProps) {
  const { label: defaultLabel, icon: Icon, className: tone, title } = CONFIG[status]
  return (
    <span
      title={title}
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1 rounded-full border px-2 text-caption font-medium whitespace-nowrap",
        tone,
        className,
      )}
    >
      <Icon className="size-3.5" aria-hidden fill={status === "featured" || status === "on-homepage" ? "currentColor" : "none"} />
      {label ?? defaultLabel}
    </span>
  )
}

/** Derive the featured badge for a video. Featured drafts are visibly different from featured published videos. */
export function featuredStatus(video: { is_featured: boolean; is_published: boolean }): StatusKind | null {
  if (!video.is_featured) return null
  return video.is_published ? "featured" : "featured-hidden"
}
