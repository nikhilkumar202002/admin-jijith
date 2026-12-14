type Scalar = string | number | boolean
export type FormValue = Scalar | Blob | null | undefined | readonly Scalar[]

interface FormDataOptions {
  /** Laravel method spoofing: PHP only parses multipart bodies on POST. */
  method?: "PATCH" | "PUT"
  /**
   * Array fields to send as a JSON-encoded string instead of indexed keys.
   * Required for arrays that may be empty (multipart cannot express "[]"),
   * e.g. the backend's `key_points`.
   */
  jsonArrays?: readonly string[]
}

/**
 * Build multipart form data for Laravel.
 * - Booleans → "1" / "0"; numbers → strings.
 * - Arrays → `name[0]`, `name[1]`… (or JSON via `jsonArrays`).
 * - `undefined` is skipped. `null` is skipped too: use explicit flags such as
 *   remove_image/remove_thumbnail to clear media.
 * - Only Blob/File values are sent as files; URL strings are never uploaded.
 * The Content-Type (and boundary) is left to the browser.
 */
export function toFormData(fields: Record<string, FormValue>, options: FormDataOptions = {}): FormData {
  const form = new FormData()
  if (options.method) form.append("_method", options.method)

  const appendScalar = (key: string, value: Scalar) => form.append(key, typeof value === "boolean" ? (value ? "1" : "0") : String(value))

  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined || value === null) continue
    if (value instanceof Blob) {
      form.append(key, value)
    } else if (Array.isArray(value)) {
      if (options.jsonArrays?.includes(key)) form.append(key, JSON.stringify(value))
      else (value as readonly Scalar[]).forEach((item, index) => appendScalar(`${key}[${index}]`, item))
    } else {
      appendScalar(key, value as Scalar)
    }
  }
  return form
}
