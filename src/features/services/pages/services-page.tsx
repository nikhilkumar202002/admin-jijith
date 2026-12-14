import { Info, Layers, Plus, SearchX } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router-dom"

import type { Service } from "@/types"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { EmptyState } from "@/components/shared/empty-state"
import { ErrorState } from "@/components/shared/error-state"
import { LoadingState } from "@/components/shared/loading-state"
import { PageHeader } from "@/components/shared/page-header"
import { SearchInput } from "@/components/shared/search-input"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ROUTES } from "@/config/routes"
import { ServicesTable } from "@/features/services/components/services-table"
import { useDeleteService, useReorderServices, useServices, useToggleServiceActive } from "@/features/services/hooks"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { pluralize } from "@/utils/formatters"

type StatusFilter = "all" | "active" | "inactive"

export function ServicesPage() {
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState<StatusFilter>("all")
  const [toDelete, setToDelete] = useState<Service | null>(null)
  const debouncedSearch = useDebouncedValue(search.trim(), 300)

  const filters = {
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(status !== "all" ? { is_active: status === "active" } : {}),
  }
  const filtered = Boolean(debouncedSearch) || status !== "all"
  const { data, isPending, isError, refetch, isRefetching, isPlaceholderData } = useServices(filters)

  const reorder = useReorderServices()
  const toggle = useToggleServiceActive()
  const remove = useDeleteService()

  const clearFilters = () => {
    setSearch("")
    setStatus("all")
  }

  const addButton = (
    <Button variant="brand" asChild>
      <Link to={ROUTES.serviceCreate}>
        <Plus aria-hidden />
        Add Service
      </Link>
    </Button>
  )

  const reorderDisabledReason = "Clear the search and status filter to reorder services."

  return (
    <>
      <PageHeader title="Services" description="Manage the services displayed on your website." actions={addButton} />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchInput value={search} onChange={setSearch} placeholder="Search services…" label="Search services by name" />
        <Select value={status} onValueChange={(v) => setStatus(v as StatusFilter)}>
          <SelectTrigger className="w-full sm:w-44" aria-label="Filter by status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
        {data && !isPending ? (
          <p className="text-meta text-muted-foreground sm:ml-auto" aria-live="polite">
            {pluralize(data.length, "service")}
            {filtered ? " found" : ""}
          </p>
        ) : null}
      </div>

      {filtered && data && data.length > 0 ? (
        <div className="mb-4 flex flex-col gap-2 rounded-lg border border-info/20 bg-info-muted px-4 py-3 text-meta text-info-text sm:flex-row sm:items-center">
          <Info className="size-4 shrink-0" aria-hidden />
          <p className="flex-1">Drag-and-drop reordering is turned off while a search or filter is active, so the full display order can't be changed by mistake.</p>
          <Button variant="outline" size="sm" className="self-start bg-card sm:self-auto" onClick={clearFilters}>
            Clear filters
          </Button>
        </div>
      ) : null}

      {isError ? (
        <ErrorState description="We couldn't load your services." onRetry={() => void refetch()} retrying={isRefetching} />
      ) : isPending ? (
        <LoadingState variant="table" rows={5} label="Loading services…" />
      ) : data.length === 0 ? (
        filtered ? (
          <EmptyState
            icon={SearchX}
            title="No matching services"
            description="Try a different name or clear the filters."
            action={
              <Button variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={Layers}
            title="No services yet"
            description="Add the services you offer. They'll appear on your website in the order you set here."
            action={addButton}
          />
        )
      ) : (
        <div className={isPlaceholderData ? "opacity-60 transition-opacity" : undefined} aria-busy={isPlaceholderData}>
          <ServicesTable
            services={data}
            reorderEnabled={!filtered && !reorder.isPending}
            reorderDisabledReason={filtered ? reorderDisabledReason : "Saving the current order…"}
            onReorder={(ordered) => reorder.mutate(ordered)}
            onToggleActive={(service) => toggle.mutate(service)}
            onDelete={setToDelete}
            pendingToggleId={toggle.isPending ? toggle.variables?.id : undefined}
          />
          {!filtered && data.length > 1 ? (
            <p className="mt-3 text-caption text-muted-foreground">
              Drag the handle — or focus it and press Space, then the arrow keys — to change the order shown on your website.
            </p>
          ) : null}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        onOpenChange={(open) => !open && setToDelete(null)}
        title="Delete this service?"
        description={
          <>
            <strong className="font-medium text-foreground">{toDelete?.name}</strong> and its image will be permanently removed from your
            website. This can't be undone.
          </>
        }
        confirmLabel="Delete service"
        destructive
        loading={remove.isPending}
        onConfirm={() => toDelete && remove.mutate(toDelete, { onSuccess: () => setToDelete(null) })}
      />
    </>
  )
}
