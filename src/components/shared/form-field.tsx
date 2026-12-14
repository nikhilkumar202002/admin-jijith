import type { ReactNode } from "react"

import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

interface FormFieldProps {
  id: string
  label: string
  children: ReactNode
  description?: ReactNode
  error?: string
  required?: boolean
  /** Current length, rendered with `maxLength` as a character counter. */
  count?: number
  maxLength?: number
  className?: string
}

/**
 * Label + control + description/error wrapper. Give the control
 * `aria-describedby={fieldDescribedBy(id, …)}` and `aria-invalid` for full a11y wiring.
 */
export function FormField({ id, label, children, description, error, required, count, maxLength, className }: FormFieldProps) {
  const over = count !== undefined && maxLength !== undefined && count > maxLength
  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor={id} className="text-body font-medium">
          {label}
          {required ? (
            <span className="text-destructive-text" aria-hidden>
              *
            </span>
          ) : null}
        </Label>
        {maxLength !== undefined && count !== undefined ? (
          <span className={cn("text-caption tabular-nums", over ? "text-destructive-text" : "text-muted-foreground")} aria-live="polite">
            {count.toLocaleString()}/{maxLength.toLocaleString()}
          </span>
        ) : null}
      </div>
      {children}
      {description && !error ? (
        <p id={`${id}-description`} className="text-caption text-muted-foreground">
          {description}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-caption font-medium text-destructive-text">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export function fieldDescribedBy(id: string, { error, description }: { error?: unknown; description?: unknown }) {
  if (error) return `${id}-error`
  if (description) return `${id}-description`
  return undefined
}
