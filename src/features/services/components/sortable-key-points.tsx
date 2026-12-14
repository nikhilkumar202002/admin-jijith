import { ListPlus, Plus, X } from "lucide-react"
import { useFieldArray, useFormContext, useWatch } from "react-hook-form"

import { DragHandle, SortableList } from "@/components/shared/sortable"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { LIMITS } from "@/config/limits"
import type { ServiceFormValues } from "@/features/services/schemas"
import { cn } from "@/lib/utils"

/** Dynamic, reorderable list of key points (useFieldArray + dnd-kit). */
export function SortableKeyPoints() {
  const {
    control,
    register,
    formState: { errors },
  } = useFormContext<ServiceFormValues>()
  const { fields, append, insert, remove, move } = useFieldArray({ control, name: "key_points" })
  const values = useWatch({ control, name: "key_points" })
  const atLimit = fields.length >= LIMITS.service.keyPointsMax
  const listError = errors.key_points?.root?.message ?? errors.key_points?.message

  return (
    <div className="space-y-3">
      {fields.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-8 text-center">
          <ListPlus className="size-5 text-muted-foreground" aria-hidden />
          <p className="text-body font-medium">No key points yet</p>
          <p className="max-w-xs text-caption text-muted-foreground">Key points are short highlights shown with this service, such as what's included.</p>
        </div>
      ) : (
        <SortableList
          items={fields}
          getId={(field) => field.id}
          getLabel={(field) => values?.[fields.indexOf(field)]?.value || `key point ${fields.indexOf(field) + 1}`}
          onReorder={(_items, from, to) => move(from, to)}
          className="space-y-2"
          renderItem={(field, index, { handleProps, setActivatorNode, isDragging }) => {
            const error = errors.key_points?.[index]?.value?.message
            const length = values?.[index]?.value?.length ?? 0
            const inputId = `key-point-${field.id}`
            return (
              <div className={cn("rounded-lg border bg-card p-1.5", isDragging && "shadow-lg ring-1 ring-border", error && "border-destructive/60")}>
                <div className="flex items-center gap-1.5">
                  <DragHandle ref={setActivatorNode} label={`Reorder key point ${index + 1}`} {...handleProps} />
                  <span className="w-5 shrink-0 text-center text-caption font-medium text-muted-foreground tabular-nums" aria-hidden>
                    {index + 1}
                  </span>
                  <label htmlFor={inputId} className="sr-only">
                    Key point {index + 1}
                  </label>
                  <Input
                    id={inputId}
                    placeholder="e.g. Colour grading and sound design"
                    maxLength={LIMITS.service.keyPointMax}
                    className="border-transparent bg-transparent shadow-none focus-visible:border-ring dark:bg-transparent"
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? `${inputId}-error` : undefined}
                    {...register(`key_points.${index}.value`)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault()
                        if (!atLimit) insert(index + 1, { value: "" })
                      }
                    }}
                  />
                  {length >= LIMITS.service.keyPointMax - 40 ? (
                    <span className="shrink-0 text-caption text-muted-foreground tabular-nums">
                      {length}/{LIMITS.service.keyPointMax}
                    </span>
                  ) : null}
                  <Button type="button" variant="ghost" size="icon-sm" onClick={() => remove(index)} aria-label={`Remove key point ${index + 1}`}>
                    <X aria-hidden />
                  </Button>
                </div>
                {error ? (
                  <p id={`${inputId}-error`} role="alert" className="px-2 pt-1 pb-0.5 text-caption font-medium text-destructive-text">
                    {error}
                  </p>
                ) : null}
              </div>
            )
          }}
        />
      )}

      {listError ? (
        <p role="alert" className="text-caption font-medium text-destructive-text">
          {listError}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => append({ value: "" })} disabled={atLimit}>
          <Plus aria-hidden />
          Add key point
        </Button>
        <p className="text-caption text-muted-foreground">
          {fields.length}/{LIMITS.service.keyPointsMax} · Press Enter to add another
        </p>
      </div>
    </div>
  )
}
