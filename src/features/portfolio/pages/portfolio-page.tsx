import { ArrowDownUp, Check, Clapperboard, Info, LayoutGrid, List, SearchX, Tags, Upload } from "lucide-react"
import { useCallback, useRef, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { toast } from "sonner"

import type { PortfolioFilters, PortfolioVideo, VideoUpdatePayload } from "@/types"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { EmptyState } from "@/components/shared/empty-state"
import { ErrorState } from "@/components/shared/error-state"
import { LoadingState } from "@/components/shared/loading-state"
import { PageHeader } from "@/components/shared/page-header"
import { SearchInput } from "@/components/shared/search-input"
import { DragHandle, SortableList } from "@/components/shared/sortable"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { IMAGE_FORMATS_LABEL, LIMITS, VIDEO_FORMATS_LABEL } from "@/config/limits"
import { ROUTES } from "@/config/routes"
import { usePortfolioCategories } from "@/features/portfolio/category-hooks"
import { BulkUploadDialog } from "@/features/portfolio/components/bulk-upload-dialog"
import { EditVideoSheet } from "@/features/portfolio/components/edit-video-sheet"
import type { VideoAction } from "@/features/portfolio/components/video-actions-menu"
import { VideoCard } from "@/features/portfolio/components/video-card"
import { VideoList } from "@/features/portfolio/components/video-list"
import { VideoPreviewDialog } from "@/features/portfolio/components/video-preview-dialog"
import { IMAGE_INPUT_ACCEPT, mediaNoun, PORTFOLIO_FORMATS_LABEL, VIDEO_INPUT_ACCEPT } from "@/features/portfolio/media"
import { useDeleteVideo, usePortfolio, useReorderVideos, useToggleFeatured, useTogglePublished, useUpdateVideo } from "@/features/portfolio/hooks"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { getErrorMessage } from "@/utils/api-error"
import { validateFile } from "@/utils/file-validation"
import { pluralize } from "@/utils/formatters"
import { readStorage, storageKeys, writeStorage } from "@/lib/storage"

type PublishFilter = "all" | "published" | "draft"
type FeaturedFilter = "all" | "featured" | "not-featured"
type MediaFilter = "all" | "video" | "image"
type ViewMode = "grid" | "list"
/** "all", "none" (uncategorised) or a category id. */
type CategoryFilter = string

const GRID_CLASSES = "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"

export function PortfolioPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState("")
  const [publishFilter, setPublishFilter] = useState<PublishFilter>("all")
  const [featuredFilter, setFeaturedFilter] = useState<FeaturedFilter>("all")
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>("all")
  const [categoryFilterRaw, setCategoryFilter] = useState<CategoryFilter>("all")
  const categories = usePortfolioCategories()
  // A category deleted while selected falls back to "all".
  const categoryFilter =
    categoryFilterRaw === "all" || categoryFilterRaw === "none" || !categories.data || categories.data.some((c) => String(c.id) === categoryFilterRaw)
      ? categoryFilterRaw
      : "all"
  const [view, setView] = useState<ViewMode>(() => (readStorage(storageKeys.portfolioView) === "list" ? "list" : "grid"))
  const [reorderMode, setReorderMode] = useState(false)
  const [preview, setPreview] = useState<PortfolioVideo | null>(null)
  const [editing, setEditing] = useState<PortfolioVideo | null>(null)
  const [toDelete, setToDelete] = useState<PortfolioVideo | null>(null)
  const [busyIds, setBusyIds] = useState<Set<number>>(() => new Set())
  const uploadOpen = searchParams.get("upload") === "1"

  const debouncedSearch = useDebouncedValue(search.trim(), 300)
  const filters: PortfolioFilters = {
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(categoryFilter !== "all" ? { category_id: categoryFilter === "none" ? ("none" as const) : Number(categoryFilter) } : {}),
    ...(mediaFilter !== "all" ? { media_type: mediaFilter } : {}),
    ...(publishFilter !== "all" ? { is_published: publishFilter === "published" } : {}),
    ...(featuredFilter !== "all" ? { is_featured: featuredFilter === "featured" } : {}),
  }
  const filtered = Object.keys(filters).length > 0

  const all = usePortfolio({})
  const filteredQuery = usePortfolio(filters)
  const active = filtered ? filteredQuery : all
  const videos = active.data

  const reorder = useReorderVideos()
  const toggleFeatured = useToggleFeatured()
  const togglePublished = useTogglePublished()
  const update = useUpdateVideo()
  const remove = useDeleteVideo()

  const replaceVideoInput = useRef<HTMLInputElement>(null)
  const replaceThumbInput = useRef<HTMLInputElement>(null)
  const replaceImageInput = useRef<HTMLInputElement>(null)
  const fileTarget = useRef<PortfolioVideo | null>(null)

  const setUploadOpen = useCallback(
    (open: boolean) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          if (open) next.set("upload", "1")
          else next.delete("upload")
          return next
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  const track = (id: number, promise: Promise<unknown>) => {
    setBusyIds((prev) => new Set(prev).add(id))
    void promise
      .catch(() => undefined)
      .finally(() =>
        setBusyIds((prev) => {
          const next = new Set(prev)
          next.delete(id)
          return next
        }),
      )
  }

  const updateVideo = (video: PortfolioVideo, payload: VideoUpdatePayload, onProgress?: (p: number) => void) =>
    update.mutateAsync({ id: video.id, payload, onProgress }).catch((error: unknown) => {
      toast.error(`Couldn't update the ${mediaNoun(video)}`, { description: getErrorMessage(error) })
      throw error
    })

  const uploadFile = (video: PortfolioVideo, payload: VideoUpdatePayload) => {
    const toastId = toast.loading(`Uploading… 0%`, { description: video.title })
    track(
      video.id,
      updateVideo(video, payload, (p) =>
        toast.loading(p >= 100 ? "Saving on the server…" : `Uploading… ${p}%`, { id: toastId, description: video.title }),
      ).finally(() => toast.dismiss(toastId)),
    )
  }

  const handleAction = (action: VideoAction, video: PortfolioVideo) => {
    switch (action) {
      case "preview":
        return setPreview(video)
      case "edit":
        return setEditing(video)
      case "replace-video":
        fileTarget.current = video
        return replaceVideoInput.current?.click()
      case "replace-image":
        fileTarget.current = video
        return replaceImageInput.current?.click()
      case "replace-thumbnail":
        fileTarget.current = video
        return replaceThumbInput.current?.click()
      case "remove-thumbnail":
        return track(video.id, updateVideo(video, { remove_thumbnail: true }))
      case "toggle-featured":
        return track(video.id, toggleFeatured.mutateAsync(video))
      case "toggle-published":
        return track(video.id, togglePublished.mutateAsync(video))
      case "delete":
        return setToDelete(video)
    }
  }

  const clearFilters = () => {
    setSearch("")
    setPublishFilter("all")
    setFeaturedFilter("all")
    setMediaFilter("all")
    setCategoryFilter("all")
  }

  const changeView = (next: string) => {
    if (next !== "grid" && next !== "list") return
    setView(next)
    writeStorage(storageKeys.portfolioView, next)
  }

  const total = all.data?.length
  const uploadButton = (
    <Button variant="brand" onClick={() => setUploadOpen(true)}>
      <Upload aria-hidden />
      Upload Media
    </Button>
  )

  const reorderToggle = (
    <Button
      variant={reorderMode ? "default" : "outline"}
      onClick={() => setReorderMode((v) => !v)}
      disabled={!reorderMode && (filtered || !all.data || all.data.length < 2)}
      aria-pressed={reorderMode}
    >
      {reorderMode ? <Check aria-hidden /> : <ArrowDownUp aria-hidden />}
      {reorderMode ? "Done" : "Reorder"}
    </Button>
  )

  return (
    <>
      <PageHeader
        title="Portfolio"
        description={
          <>
            {total === undefined
              ? "Manage the videos and images on your website."
              : `${pluralize(total, "item")} · Manage the videos and images on your website.`}
          </>
        }
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to={ROUTES.portfolioCategories}>
                <Tags aria-hidden />
                Categories
              </Link>
            </Button>
            {uploadButton}
          </>
        }
      />

      {reorderMode ? (
        <div className="mb-4 flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-card sm:flex-row sm:items-center">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand text-brand-foreground">
            <ArrowDownUp className="size-4" aria-hidden />
          </span>
          <div className="flex-1">
            <p className="text-body font-medium">Reorder mode</p>
            <p className="text-meta text-muted-foreground">
              Drag items into the order you want on your website — or focus a handle, press Space, then use the arrow keys. Each change is saved
              automatically.
            </p>
          </div>
          {reorderToggle}
        </div>
      ) : (
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
          <SearchInput value={search} onChange={setSearch} placeholder="Search portfolio…" label="Search portfolio by title" className="lg:max-w-xs" />
          <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
            <Select value={mediaFilter} onValueChange={(v) => setMediaFilter(v as MediaFilter)}>
              <SelectTrigger className="w-full sm:w-36" aria-label="Filter by media type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All media</SelectItem>
                <SelectItem value="video">Videos</SelectItem>
                <SelectItem value="image">Images</SelectItem>
              </SelectContent>
            </Select>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full sm:w-44" aria-label="Filter by category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                <SelectItem value="none">Uncategorised</SelectItem>
                {categories.data?.map((category) => (
                  <SelectItem key={category.id} value={String(category.id)}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={publishFilter} onValueChange={(v) => setPublishFilter(v as PublishFilter)}>
              <SelectTrigger className="w-full sm:w-40" aria-label="Filter by publication status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="published">Published</SelectItem>
                <SelectItem value="draft">Drafts</SelectItem>
              </SelectContent>
            </Select>
            <Select value={featuredFilter} onValueChange={(v) => setFeaturedFilter(v as FeaturedFilter)}>
              <SelectTrigger className="w-full sm:w-40" aria-label="Filter by featured status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Any featured</SelectItem>
                <SelectItem value="featured">Featured</SelectItem>
                <SelectItem value="not-featured">Not featured</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2 lg:ml-auto">
            <ToggleGroup type="single" variant="outline" value={view} onValueChange={changeView} aria-label="View">
              <ToggleGroupItem value="grid" aria-label="Grid view" className="h-9 w-9 data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                <LayoutGrid aria-hidden />
              </ToggleGroupItem>
              <ToggleGroupItem value="list" aria-label="List view" className="h-9 w-9 data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                <List aria-hidden />
              </ToggleGroupItem>
            </ToggleGroup>
            {filtered ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <span tabIndex={0} className="rounded-lg">
                    {reorderToggle}
                  </span>
                </TooltipTrigger>
                <TooltipContent>Clear the search and filters to reorder the full portfolio.</TooltipContent>
              </Tooltip>
            ) : (
              reorderToggle
            )}
          </div>
        </div>
      )}

      {!reorderMode ? (
        <div className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-meta text-muted-foreground">
          <Info className="size-4 shrink-0" aria-hidden />
          <span>Only items that are both featured and published appear on your homepage. Use the switches on each item to change them.</span>
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge status="featured" label="Featured · On homepage" />
            <StatusBadge status="featured-hidden" />
          </span>
        </div>
      ) : null}

      {active.isError ? (
        <ErrorState description="We couldn't load your portfolio." onRetry={() => void active.refetch()} retrying={active.isRefetching} />
      ) : active.isPending ? (
        view === "grid" || reorderMode ? (
          <LoadingState variant="grid" rows={8} label="Loading videos…" />
        ) : (
          <LoadingState variant="table" rows={6} label="Loading videos…" />
        )
      ) : !videos || videos.length === 0 ? (
        filtered ? (
          <EmptyState
            icon={SearchX}
            title="No matching items"
            description="Try a different title or clear the filters."
            action={
              <Button variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={Clapperboard}
            title="Your portfolio is empty"
            description={`Upload ${PORTFOLIO_FORMATS_LABEL} to showcase your work. You can upload up to ${LIMITS.video.maxFiles} at a time.`}
            action={uploadButton}
          />
        )
      ) : reorderMode ? (
        <SortableList
          items={videos}
          layout="grid"
          getId={(v) => v.id}
          getLabel={(v) => v.title}
          onReorder={(ordered) => reorder.mutate(ordered)}
          className={GRID_CLASSES}
          renderItem={(video, index, { handleProps, setActivatorNode, isDragging }) => (
            <VideoCard
              video={video}
              onAction={handleAction}
              reorder={{
                position: index + 1,
                isDragging,
                handle: <DragHandle ref={setActivatorNode} label={`Reorder ${video.title}`} {...handleProps} />,
              }}
            />
          )}
        />
      ) : (
        <div className={active.isPlaceholderData ? "opacity-60 transition-opacity" : undefined} aria-busy={active.isPlaceholderData}>
          {filtered ? (
            <p className="mb-3 text-meta text-muted-foreground" aria-live="polite">
              {pluralize(videos.length, "item")} found
            </p>
          ) : null}
          {view === "grid" ? (
            <ul className={GRID_CLASSES} aria-label="Portfolio items">
              {videos.map((video) => (
                <li key={video.id}>
                  <VideoCard video={video} onAction={handleAction} busy={busyIds.has(video.id)} />
                </li>
              ))}
            </ul>
          ) : (
            <VideoList videos={videos} onAction={handleAction} busyIds={busyIds} />
          )}
        </div>
      )}

      {/* Hidden inputs used by the "Replace video", "Replace image" and "Replace thumbnail" actions. */}
      <input
        ref={replaceVideoInput}
        type="file"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        accept={VIDEO_INPUT_ACCEPT}
        onChange={(event) => {
          const file = event.target.files?.[0]
          const video = fileTarget.current
          event.target.value = ""
          if (!file || !video) return
          const problem = validateFile(file, LIMITS.video.accept, LIMITS.video.maxBytes, VIDEO_FORMATS_LABEL)
          if (problem) toast.error("Video not replaced", { description: problem })
          else uploadFile(video, { video: file })
        }}
      />
      <input
        ref={replaceThumbInput}
        type="file"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        accept={IMAGE_INPUT_ACCEPT}
        onChange={(event) => {
          const file = event.target.files?.[0]
          const video = fileTarget.current
          event.target.value = ""
          if (!file || !video) return
          const problem = validateFile(file, LIMITS.service.imageAccept, LIMITS.video.thumbnailMaxBytes, IMAGE_FORMATS_LABEL)
          if (problem) toast.error("Thumbnail not updated", { description: problem })
          else uploadFile(video, { thumbnail: file })
        }}
      />

      <input
        ref={replaceImageInput}
        type="file"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        accept={IMAGE_INPUT_ACCEPT}
        onChange={(event) => {
          const file = event.target.files?.[0]
          const video = fileTarget.current
          event.target.value = ""
          if (!file || !video) return
          const problem = validateFile(file, LIMITS.image.accept, LIMITS.image.maxBytes, IMAGE_FORMATS_LABEL)
          if (problem) toast.error("Image not replaced", { description: problem })
          else uploadFile(video, { image: file })
        }}
      />

      <BulkUploadDialog open={uploadOpen} onOpenChange={setUploadOpen} />
      <VideoPreviewDialog video={preview} onOpenChange={(open) => !open && setPreview(null)} />
      <EditVideoSheet video={editing} onOpenChange={(open) => !open && setEditing(null)} />
      <ConfirmDialog
        open={Boolean(toDelete)}
        onOpenChange={(open) => !open && setToDelete(null)}
        title={`Delete this ${toDelete ? mediaNoun(toDelete) : "item"}?`}
        description={
          <>
            <strong className="font-medium text-foreground">{toDelete?.title}</strong>
            {toDelete && mediaNoun(toDelete) === "video" ? " and its thumbnail" : ""} will be permanently deleted and removed from your website. This
            can't be undone.
          </>
        }
        confirmLabel={`Delete ${toDelete ? mediaNoun(toDelete) : "item"}`}
        destructive
        loading={remove.isPending}
        onConfirm={() => toDelete && remove.mutate(toDelete, { onSuccess: () => setToDelete(null) })}
      />
    </>
  )
}
