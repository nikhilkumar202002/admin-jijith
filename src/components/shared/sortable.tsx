import { closestCenter, DndContext, type DragEndEvent, type UniqueIdentifier } from "@dnd-kit/core"
import { restrictToParentElement } from "@dnd-kit/modifiers"
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { GripVertical } from "lucide-react"
import { forwardRef, type ComponentProps, type CSSProperties, type ReactNode } from "react"

import { makeAnnouncements, SCREEN_READER_INSTRUCTIONS, useSortableSensors } from "@/components/shared/sortable-utils"
import { cn } from "@/lib/utils"

/** Accessible drag handle. Spread `attributes` and `listeners` from useSortable onto it. */
export const DragHandle = forwardRef<HTMLButtonElement, ComponentProps<"button"> & { label: string }>(function DragHandle(
  { label, className, disabled, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      disabled={disabled}
      className={cn(
        "flex size-8 shrink-0 touch-none items-center justify-center rounded-md text-muted-foreground transition-colors",
        "hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none",
        "cursor-grab active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent",
        className,
      )}
      {...props}
    >
      <GripVertical className="size-4" aria-hidden />
    </button>
  )
})

export interface SortableRenderProps {
  handleProps: ComponentProps<"button">
  setActivatorNode: (element: HTMLElement | null) => void
  isDragging: boolean
}

interface SortableListProps<T> {
  items: T[]
  getId: (item: T) => UniqueIdentifier
  getLabel: (item: T) => string
  onReorder: (items: T[], from: number, to: number) => void
  renderItem: (item: T, index: number, sortable: SortableRenderProps) => ReactNode
  layout?: "vertical" | "grid"
  className?: string
  itemClassName?: string
  disabled?: boolean
}

/** Generic keyboard- and pointer-accessible sortable list (vertical or grid). */
export function SortableList<T>({
  items,
  getId,
  getLabel,
  onReorder,
  renderItem,
  layout = "vertical",
  className,
  itemClassName,
  disabled,
}: SortableListProps<T>) {
  const sensors = useSortableSensors()
  const ids = items.map(getId)
  const labelFor = (id: UniqueIdentifier) => {
    const item = items.find((i) => getId(i) === id)
    return item ? `“${getLabel(item)}”` : "item"
  }

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    const from = ids.indexOf(active.id)
    const to = ids.indexOf(over.id)
    if (from < 0 || to < 0) return
    onReorder(arrayMove(items, from, to), from, to)
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
      modifiers={layout === "vertical" ? [restrictToParentElement] : undefined}
      accessibility={{
        screenReaderInstructions: SCREEN_READER_INSTRUCTIONS,
        announcements: makeAnnouncements(labelFor, (id) => ids.indexOf(id) + 1, () => ids.length),
      }}
    >
      <SortableContext items={ids} strategy={layout === "grid" ? rectSortingStrategy : verticalListSortingStrategy} disabled={disabled}>
        <div className={className}>
          {items.map((item, index) => (
            <SortableItem key={getId(item)} id={getId(item)} className={itemClassName}>
              {(sortable) => renderItem(item, index, sortable)}
            </SortableItem>
          ))}
        </div>
      </SortableContext>
    </DndContext>
  )
}

function SortableItem({ id, className, children }: { id: UniqueIdentifier; className?: string; children: (props: SortableRenderProps) => ReactNode }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id })
  const style: CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition,
    zIndex: isDragging ? 10 : undefined,
    position: "relative",
  }
  return (
    <div ref={setNodeRef} style={style} className={cn(className, isDragging && "opacity-90")}>
      {children({ handleProps: { ...attributes, ...listeners }, setActivatorNode: setActivatorNodeRef, isDragging })}
    </div>
  )
}
