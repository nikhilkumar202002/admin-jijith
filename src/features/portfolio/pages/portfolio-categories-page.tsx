import { ArrowLeft, Check, Loader2, Pencil, Plus, Tags, Trash2, X } from "lucide-react"
import { useState, type FormEvent, type ReactNode } from "react"
import { Link } from "react-router-dom"
import { toast } from "sonner"

import type { PortfolioCategory } from "@/types"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { EmptyState } from "@/components/shared/empty-state"
import { ErrorState } from "@/components/shared/error-state"
import { LoadingState } from "@/components/shared/loading-state"
import { PageHeader } from "@/components/shared/page-header"
import { DragHandle, SortableList } from "@/components/shared/sortable"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { LIMITS } from "@/config/limits"
import { ROUTES } from "@/config/routes"
import {
  useCreateCategory,
  useDeleteCategory,
  usePortfolioCategories,
  useRenameCategory,
  useReorderCategories,
} from "@/features/portfolio/category-hooks"
import { fieldDescribedBy } from "@/lib/a11y"
import { cn } from "@/lib/utils"
import { toApiError } from "@/utils/api-error"
import { pluralize } from "@/utils/formatters"

/** 422 `name` message next to the input; anything else as a toast. Returns the inline message, if any. */
function nameError(error: unknown, title: string): string | null {
  const apiError = toApiError(error)
  if (apiError.isCancelled || apiError.kind === "unauthorized") return null
  const field = apiError.firstFieldError("name")
  if (field) return field
  toast.error(title, { description: apiError.displayMessage })
  return null
}

function validateName(name: string): string | null {
  if (!name) return "Enter a category name."
  if (name.length > LIMITS.category.nameMax) return `Use ${LIMITS.category.nameMax} characters or fewer.`
  return null
}

export function PortfolioCategoriesPage() {
  const { data, isPending, isError, refetch, isRefetching } = usePortfolioCategories()
  const reorder = useReorderCategories()
  const remove = useDeleteCategory()
  const [editingId, setEditingId] = useState<number | null>(null)
  const [toDelete, setToDelete] = useState<PortfolioCategory | null>(null)

  return (
    <>
      <PageHeader
        title="Portfolio Categories"
        description={
          <>
            {data ? `${pluralize(data.length, "category", "categories")} · ` : null}
            Group your videos. Categories with published videos appear as filter tabs on your portfolio page.
          </>
        }
        actions={
          <Button variant="outline" asChild>
            <Link to={ROUTES.portfolio}>
              <ArrowLeft aria-hidden />
              Back to Portfolio
            </Link>
          </Button>
        }
      />

      <AddCategoryForm />

      {isError ? (
        <ErrorState description="We couldn't load your categories." onRetry={() => void refetch()} retrying={isRefetching} />
      ) : isPending ? (
        <LoadingState variant="table" rows={4} label="Loading categories…" />
      ) : data.length === 0 ? (
        <EmptyState
          icon={Tags}
          title="No categories yet"
          description="Add categories such as “Motion Graphics” or “Commercials”, then assign them to your videos."
        />
      ) : (
        <>
          <SortableList
            items={data}
            getId={(c) => c.id}
            getLabel={(c) => c.name}
            onReorder={(ordered) => reorder.mutate(ordered)}
            disabled={reorder.isPending || editingId !== null}
            className="overflow-hidden rounded-xl border bg-card shadow-card"
            itemClassName="border-b bg-card last:border-b-0"
            renderItem={(category, index, { handleProps, setActivatorNode, isDragging }) => (
              <CategoryRow
                category={category}
                position={index + 1}
                editing={editingId === category.id}
                onEdit={() => setEditingId(category.id)}
                onEditDone={() => setEditingId(null)}
                onDelete={() => setToDelete(category)}
                isDragging={isDragging}
                handle={
                  <DragHandle
                    ref={setActivatorNode}
                    label={`Reorder ${category.name}`}
                    disabled={data.length < 2 || reorder.isPending || editingId !== null}
                    {...handleProps}
                  />
                }
              />
            )}
          />
          {data.length > 1 ? (
            <p className="mt-3 text-caption text-muted-foreground">
              Drag the handle — or focus it and press Space, then the arrow keys — to set the order of the filter tabs on your website.
            </p>
          ) : null}
        </>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        onOpenChange={(open) => !open && setToDelete(null)}
        title="Delete this category?"
        description={
          <>
            <strong className="font-medium text-foreground">{toDelete?.name}</strong> will be removed from your website.
            {toDelete?.videos_count
              ? ` Its ${pluralize(toDelete.videos_count, "video")} will be kept and become uncategorised.`
              : " No videos use it."}
          </>
        }
        confirmLabel="Delete category"
        destructive
        loading={remove.isPending}
        onConfirm={() => toDelete && remove.mutate(toDelete, { onSuccess: () => setToDelete(null) })}
      />
    </>
  )
}

function AddCategoryForm() {
  const create = useCreateCategory()
  const [name, setName] = useState("")
  const [error, setError] = useState<string | null>(null)

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const value = name.trim()
    const problem = validateName(value)
    if (problem) return setError(problem)
    try {
      await create.mutateAsync(value)
      setName("")
      setError(null)
    } catch (e) {
      setError(nameError(e, "Couldn't create the category"))
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="mb-5 rounded-xl border bg-card p-4 shadow-card">
      <label htmlFor="new-category" className="text-body font-medium">
        Add a category
      </label>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-start">
        <Input
          id="new-category"
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            if (error) setError(null)
          }}
          placeholder="e.g. Motion Graphics"
          aria-invalid={Boolean(error)}
          aria-describedby={fieldDescribedBy("new-category", { error })}
          className="sm:max-w-sm"
        />
        <Button type="submit" variant="brand" disabled={create.isPending}>
          {create.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Plus aria-hidden />}
          Add category
        </Button>
      </div>
      {error ? (
        <p id="new-category-error" role="alert" className="mt-2 text-caption font-medium text-destructive-text">
          {error}
        </p>
      ) : null}
    </form>
  )
}

interface CategoryRowProps {
  category: PortfolioCategory
  position: number
  editing: boolean
  onEdit: () => void
  onEditDone: () => void
  onDelete: () => void
  isDragging: boolean
  handle: ReactNode
}

function CategoryRow({ category, position, editing, onEdit, onEditDone, onDelete, isDragging, handle }: CategoryRowProps) {
  const count = category.videos_count ?? 0
  return (
    <div className={cn("flex items-center gap-3 px-3 py-3 sm:px-4", isDragging && "shadow-xl ring-2 ring-foreground/15")}>
      {handle}
      <span className="hidden w-6 text-center text-caption text-muted-foreground tabular-nums sm:inline" aria-hidden>
        {position}
      </span>
      {editing ? (
        <RenameForm category={category} onDone={onEditDone} />
      ) : (
        <>
          <div className="min-w-0 flex-1">
            <p className="truncate text-body font-medium" title={category.name}>
              {category.name}
            </p>
            <p className="truncate text-caption text-muted-foreground">
              {pluralize(count, "video")} · /{category.slug}
            </p>
          </div>
          <Button variant="ghost" size="icon-sm" aria-label={`Rename ${category.name}`} onClick={onEdit}>
            <Pencil aria-hidden />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label={`Delete ${category.name}`} onClick={onDelete} className="text-destructive-text hover:text-destructive-text">
            <Trash2 aria-hidden />
          </Button>
        </>
      )}
    </div>
  )
}

function RenameForm({ category, onDone }: { category: PortfolioCategory; onDone: () => void }) {
  const rename = useRenameCategory()
  const [name, setName] = useState(category.name)
  const [error, setError] = useState<string | null>(null)
  const inputId = `category-name-${category.id}`

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const value = name.trim()
    if (value === category.name) return onDone()
    const problem = validateName(value)
    if (problem) return setError(problem)
    try {
      await rename.mutateAsync({ id: category.id, name: value })
      onDone()
    } catch (e) {
      setError(nameError(e, "Couldn't rename the category"))
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="min-w-0 flex-1">
      <div className="flex items-center gap-2">
        <Input
          id={inputId}
          value={name}
          autoFocus
          onChange={(event) => {
            setName(event.target.value)
            if (error) setError(null)
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault()
              onDone()
            }
          }}
          aria-label="Category name"
          aria-invalid={Boolean(error)}
          aria-describedby={fieldDescribedBy(inputId, { error, description: true })}
          className="h-8"
        />
        <Button type="submit" size="icon-sm" aria-label="Save name" disabled={rename.isPending}>
          {rename.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Check aria-hidden />}
        </Button>
        <Button type="button" variant="ghost" size="icon-sm" aria-label="Cancel renaming" onClick={onDone} disabled={rename.isPending}>
          <X aria-hidden />
        </Button>
      </div>
      {error ? (
        <p id={`${inputId}-error`} role="alert" className="mt-1.5 text-caption font-medium text-destructive-text">
          {error}
        </p>
      ) : (
        <p id={`${inputId}-description`} className="mt-1.5 text-caption text-muted-foreground">
          The web address (/{category.slug}) stays the same, so existing links keep working.
        </p>
      )}
    </form>
  )
}
