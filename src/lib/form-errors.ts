import type { FieldPath, FieldValues, UseFormSetError } from "react-hook-form"
import { toast } from "sonner"

import { applyServerErrors, toApiError } from "@/utils/api-error"

/**
 * Report a failed form submission: 422 messages go next to their fields; anything
 * that cannot be attached to a field (or any other failure) is shown as a toast.
 * The form keeps the user's input either way.
 */
export function reportFormError<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  mapField: (serverField: string) => FieldPath<T> | null,
  title: string,
): void {
  const apiError = toApiError(error)
  if (apiError.isCancelled) return
  if (apiError.isValidation) {
    const unmapped = applyServerErrors(apiError, setError, mapField)
    if (unmapped.length) toast.error(title, { description: unmapped[0] })
    else if (Object.keys(apiError.fieldErrors).length === 0) toast.error(title, { description: apiError.message })
    return
  }
  // A 401 is reported once by the session-expiry handler.
  if (apiError.kind === "unauthorized") return
  toast.error(title, { description: apiError.displayMessage })
}
