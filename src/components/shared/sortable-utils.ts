import {
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type Announcements,
  type UniqueIdentifier,
} from "@dnd-kit/core"
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable"

/** Pointer (with a small drag threshold), touch (press-and-hold) and keyboard sensors. */
export function useSortableSensors() {
  return useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
}

export const SCREEN_READER_INSTRUCTIONS = {
  draggable:
    "To reorder, press Space or Enter to pick up the item. Use the arrow keys to move it, then press Space or Enter again to drop it, or Escape to cancel.",
}

export function makeAnnouncements(getLabel: (id: UniqueIdentifier) => string, getPosition: (id: UniqueIdentifier) => number, total: () => number): Announcements {
  return {
    onDragStart: ({ active }) => `Picked up ${getLabel(active.id)}. Position ${getPosition(active.id)} of ${total()}.`,
    onDragOver: ({ active, over }) =>
      over ? `${getLabel(active.id)} moved to position ${getPosition(over.id)} of ${total()}.` : `${getLabel(active.id)} is no longer over a drop position.`,
    onDragEnd: ({ active, over }) =>
      over ? `${getLabel(active.id)} dropped at position ${getPosition(over.id)} of ${total()}.` : `${getLabel(active.id)} dropped.`,
    onDragCancel: ({ active }) => `Reordering cancelled. ${getLabel(active.id)} returned to its original position.`,
  }
}
