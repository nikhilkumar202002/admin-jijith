import { Eye, Star } from "lucide-react"
import { useId } from "react"

import type { PortfolioVideo } from "@/types"
import { Switch } from "@/components/ui/switch"
import { visibilityNote } from "@/features/portfolio/hooks"
import { cn } from "@/lib/utils"

interface VisibilityTogglesProps {
  video: PortfolioVideo
  onTogglePublished: () => void
  onToggleFeatured: () => void
  disabled?: boolean
  /** "row": side by side (cards). "stack": one under the other (table cells). */
  layout?: "row" | "stack"
  className?: string
}

/**
 * Inline Published / Featured switches. Each change is saved immediately through the
 * status and featured endpoints; the switch is disabled while the item is busy.
 */
export function VisibilityToggles({ video, onTogglePublished, onToggleFeatured, disabled, layout = "row", className }: VisibilityTogglesProps) {
  const id = useId()
  const noteId = `${id}-note`
  return (
    <div className={cn("space-y-1.5", className)}>
      <div className={cn("flex gap-x-4 gap-y-2", layout === "row" ? "flex-wrap items-center" : "flex-col")}>
        <Toggle
          id={`${id}-published`}
          label="Published"
          icon={Eye}
          checked={video.is_published}
          onChange={onTogglePublished}
          disabled={disabled}
          describedBy={noteId}
          ariaLabel={`${video.is_published ? "Unpublish" : "Publish"} ${video.title}`}
        />
        <Toggle
          id={`${id}-featured`}
          label="Featured"
          icon={Star}
          checked={video.is_featured}
          onChange={onToggleFeatured}
          disabled={disabled}
          describedBy={noteId}
          ariaLabel={`${video.is_featured ? "Unmark" : "Mark"} ${video.title} as featured`}
          tone="brand"
        />
      </div>
      <p
        id={noteId}
        className={cn("text-caption", video.is_featured && !video.is_published ? "text-warning-text" : "text-muted-foreground", layout === "stack" && "sr-only")}
      >
        {visibilityNote(video)}
      </p>
    </div>
  )
}

interface ToggleProps {
  id: string
  label: string
  icon: typeof Eye
  checked: boolean
  onChange: () => void
  disabled?: boolean
  describedBy: string
  ariaLabel: string
  tone?: "default" | "brand"
}

function Toggle({ id, label, icon: Icon, checked, onChange, disabled, describedBy, ariaLabel, tone = "default" }: ToggleProps) {
  return (
    <div className="flex items-center gap-2">
      <Switch
        id={id}
        size="sm"
        checked={checked}
        onCheckedChange={onChange}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-describedby={describedBy}
        className={cn(tone === "brand" && "data-checked:bg-brand")}
      />
      <label
        htmlFor={id}
        className={cn(
          "inline-flex cursor-pointer items-center gap-1 text-caption font-medium select-none",
          checked ? "text-foreground" : "text-muted-foreground",
          disabled && "cursor-not-allowed opacity-60",
        )}
      >
        <Icon className={cn("size-3.5", checked && tone === "brand" && "fill-current text-brand")} aria-hidden />
        {label}
      </label>
    </div>
  )
}
