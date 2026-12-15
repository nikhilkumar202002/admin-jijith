import { Eye, EyeOff, FileImage, FileVideo, ImageMinus, ImagePlus, MoreHorizontal, Pencil, Play, Star, StarOff, Trash2 } from "lucide-react"

import type { PortfolioVideo } from "@/types"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { isImageItem } from "@/features/portfolio/media"
import { cn } from "@/lib/utils"

export type VideoAction =
  | "preview"
  | "edit"
  | "replace-video"
  /** Image items only. */
  | "replace-image"
  | "replace-thumbnail"
  | "remove-thumbnail"
  | "toggle-featured"
  | "toggle-published"
  | "delete"

interface VideoActionsMenuProps {
  video: PortfolioVideo
  onAction: (action: VideoAction, video: PortfolioVideo) => void
  disabled?: boolean
  className?: string
}

export function VideoActionsMenu({ video, onAction, disabled, className }: VideoActionsMenuProps) {
  const act = (action: VideoAction) => () => onAction(action, video)
  const isImage = isImageItem(video)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" className={cn("shrink-0", className)} aria-label={`Actions for ${video.title}`} disabled={disabled}>
          <MoreHorizontal aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuItem onSelect={act("preview")}>
          {isImage ? <Eye aria-hidden /> : <Play aria-hidden />}
          Preview
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={act("edit")}>
          <Pencil aria-hidden />
          Edit details
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {isImage ? (
          <DropdownMenuItem onSelect={act("replace-image")}>
            <FileImage aria-hidden />
            Replace image
          </DropdownMenuItem>
        ) : (
          <>
            <DropdownMenuItem onSelect={act("replace-video")}>
              <FileVideo aria-hidden />
              Replace video
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={act("replace-thumbnail")}>
              <ImagePlus aria-hidden />
              {video.thumbnail_url ? "Replace thumbnail" : "Add thumbnail"}
            </DropdownMenuItem>
            {video.thumbnail_url ? (
              <DropdownMenuItem onSelect={act("remove-thumbnail")}>
                <ImageMinus aria-hidden />
                Remove thumbnail
              </DropdownMenuItem>
            ) : null}
          </>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={act("toggle-featured")}>
          {video.is_featured ? <StarOff aria-hidden /> : <Star aria-hidden />}
          {video.is_featured ? "Unmark as featured" : "Mark as featured"}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={act("toggle-published")}>
          {video.is_published ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
          {video.is_published ? "Unpublish" : "Publish"}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={act("delete")}>
          <Trash2 aria-hidden />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
