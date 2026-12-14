import { closestCenter, DndContext, type DragEndEvent } from "@dnd-kit/core"
import { restrictToVerticalAxis } from "@dnd-kit/modifiers"
import { arrayMove, SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { ImageIcon, MoreHorizontal, Pencil, Power, PowerOff, Trash2 } from "lucide-react"
import type { CSSProperties } from "react"
import { Link, useNavigate } from "react-router-dom"

import type { Service } from "@/types"
import { DragHandle } from "@/components/shared/sortable"
import { makeAnnouncements, SCREEN_READER_INSTRUCTIONS, useSortableSensors } from "@/components/shared/sortable-utils"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { ROUTES } from "@/config/routes"
import { formatDate, formatRelative } from "@/utils/formatters"
import { cn } from "@/lib/utils"

interface ServicesTableProps {
  services: Service[]
  reorderEnabled: boolean
  reorderDisabledReason?: string
  onReorder: (ordered: Service[]) => void
  onToggleActive: (service: Service) => void
  onDelete: (service: Service) => void
  pendingToggleId?: number
}

export function ServicesTable({ services, reorderEnabled, reorderDisabledReason, onReorder, onToggleActive, onDelete, pendingToggleId }: ServicesTableProps) {
  const sensors = useSortableSensors()
  const ids = services.map((s) => s.id)
  const label = (id: string | number) => `“${services.find((s) => s.id === id)?.name ?? "service"}”`

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    onReorder(arrayMove(services, ids.indexOf(Number(active.id)), ids.indexOf(Number(over.id))))
  }

  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-card">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        modifiers={[restrictToVerticalAxis]}
        onDragEnd={onDragEnd}
        accessibility={{
          screenReaderInstructions: SCREEN_READER_INSTRUCTIONS,
          announcements: makeAnnouncements(label, (id) => ids.indexOf(Number(id)) + 1, () => ids.length),
        }}
      >
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead className="w-12 pl-3">
                <span className="sr-only">Reorder</span>
              </TableHead>
              <TableHead className="w-16">
                <span className="sr-only">Image</span>
              </TableHead>
              <TableHead>Service</TableHead>
              <TableHead className="hidden text-center md:table-cell">Key points</TableHead>
              <TableHead className="hidden text-center lg:table-cell">Order</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden xl:table-cell">Last updated</TableHead>
              <TableHead className="w-14 pr-3 text-right">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <SortableContext items={ids} strategy={verticalListSortingStrategy} disabled={!reorderEnabled}>
              {services.map((service, index) => (
                <ServiceRow
                  key={service.id}
                  service={service}
                  position={index + 1}
                  reorderEnabled={reorderEnabled}
                  reorderDisabledReason={reorderDisabledReason}
                  onToggleActive={onToggleActive}
                  onDelete={onDelete}
                  togglePending={pendingToggleId === service.id}
                />
              ))}
            </SortableContext>
          </TableBody>
        </Table>
      </DndContext>
    </div>
  )
}

interface ServiceRowProps {
  service: Service
  position: number
  reorderEnabled: boolean
  reorderDisabledReason?: string
  onToggleActive: (service: Service) => void
  onDelete: (service: Service) => void
  togglePending: boolean
}

function ServiceRow({ service, position, reorderEnabled, reorderDisabledReason, onToggleActive, onDelete, togglePending }: ServiceRowProps) {
  const navigate = useNavigate()
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: service.id })
  const style: CSSProperties = { transform: CSS.Translate.toString(transform), transition, position: "relative", zIndex: isDragging ? 10 : undefined }
  const switchId = `service-active-${service.id}`

  const handle = (
    <DragHandle
      ref={setActivatorNodeRef}
      label={`Reorder ${service.name}`}
      disabled={!reorderEnabled}
      {...(reorderEnabled ? { ...attributes, ...listeners } : {})}
    />
  )

  return (
    <TableRow ref={setNodeRef} style={style} className={cn("group", isDragging && "bg-card shadow-lg ring-1 ring-border")}>
      <TableCell className="pl-3">
        {reorderEnabled ? (
          handle
        ) : (
          <Tooltip>
            <TooltipTrigger asChild>
              <span tabIndex={0} className="inline-flex rounded-md focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none">
                {handle}
              </span>
            </TooltipTrigger>
            <TooltipContent>{reorderDisabledReason}</TooltipContent>
          </Tooltip>
        )}
      </TableCell>
      <TableCell>
        <div className={cn("size-11 overflow-hidden rounded-lg border", !service.image_url && "media-placeholder flex items-center justify-center")}>
          {service.image_url ? (
            <img src={service.image_url} alt="" loading="lazy" className="size-full object-cover" />
          ) : (
            <ImageIcon className="size-4 text-muted-foreground" aria-label="No image" />
          )}
        </div>
      </TableCell>
      <TableCell className="max-w-0 min-w-40 whitespace-normal">
        <Link
          to={ROUTES.serviceEdit(service.id)}
          className="block truncate text-body font-medium underline-offset-4 outline-none hover:underline focus-visible:underline"
        >
          {service.name}
        </Link>
        <p className="truncate text-caption text-muted-foreground md:hidden">
          {service.key_points.length} key {service.key_points.length === 1 ? "point" : "points"}
        </p>
      </TableCell>
      <TableCell className="hidden text-center tabular-nums md:table-cell">{service.key_points.length}</TableCell>
      <TableCell className="hidden text-center tabular-nums lg:table-cell">
        <span className="inline-flex size-7 items-center justify-center rounded-md bg-muted text-meta font-medium">{position}</span>
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-2">
          <Switch
            id={switchId}
            checked={service.is_active}
            disabled={togglePending}
            onCheckedChange={() => onToggleActive(service)}
            aria-label={`${service.name}: ${service.is_active ? "active" : "inactive"}. Toggle status`}
          />
          <label htmlFor={switchId} className={cn("text-meta font-medium", service.is_active ? "text-success-text" : "text-muted-foreground")}>
            {service.is_active ? "Active" : "Inactive"}
          </label>
        </div>
      </TableCell>
      <TableCell className="hidden text-meta text-muted-foreground xl:table-cell">
        <time dateTime={service.updated_at ?? undefined} title={formatDate(service.updated_at)}>
          {formatRelative(service.updated_at)}
        </time>
      </TableCell>
      <TableCell className="pr-3 text-right">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${service.name}`}>
              <MoreHorizontal aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onSelect={() => navigate(ROUTES.serviceEdit(service.id))}>
              <Pencil aria-hidden />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onToggleActive(service)} disabled={togglePending}>
              {service.is_active ? <PowerOff aria-hidden /> : <Power aria-hidden />}
              {service.is_active ? "Deactivate" : "Activate"}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => onDelete(service)}>
              <Trash2 aria-hidden />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </TableCell>
    </TableRow>
  )
}
