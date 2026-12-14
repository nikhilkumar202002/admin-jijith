/** aria-describedby value for a FormField control: the error takes precedence over the description. */
export function fieldDescribedBy(id: string, { error, description }: { error?: unknown; description?: unknown }) {
  if (error) return `${id}-error`
  if (description) return `${id}-description`
  return undefined
}
