/**
 * Centralised, validated build-time configuration (import.meta.env).
 * Never put passwords, tokens or other secrets in VITE_* variables: they are
 * embedded in the public JavaScript bundle.
 */

function trimSlash(value: string): string {
  return value.replace(/\/+$/, "")
}

function readUrl(name: string, value: string | undefined, errors: string[], { requireHttpsInProd }: { requireHttpsInProd: boolean }): string {
  if (!value) {
    errors.push(`${name} is not set.`)
    return ""
  }
  try {
    const url = new URL(value)
    if (!["http:", "https:"].includes(url.protocol)) errors.push(`${name} must be an http(s) URL.`)
    if (requireHttpsInProd && import.meta.env.PROD && url.protocol !== "https:") {
      errors.push(`${name} must use https in production builds.`)
    }
  } catch {
    errors.push(`${name} is not a valid URL ("${value}").`)
  }
  return trimSlash(value)
}

const errors: string[] = []

export const env = {
  appName: import.meta.env.VITE_APP_NAME?.trim() || "Jijith Portfolio CMS",
  apiBaseUrl: readUrl("VITE_API_BASE_URL", import.meta.env.VITE_API_BASE_URL, errors, { requireHttpsInProd: true }),
  websiteUrl: readUrl("VITE_WEBSITE_URL", import.meta.env.VITE_WEBSITE_URL, errors, { requireHttpsInProd: false }),
  /**
   * Send an Idempotency-Key header with uploads. Requires the API's CORS config to
   * allow that header (see docs/ADMIN_API_INTEGRATION.md → blockers). Default: off.
   */
  uploadIdempotency: import.meta.env.VITE_UPLOAD_IDEMPOTENCY === "true",
} as const

/** Configuration problems, shown instead of the app so a broken deploy fails loudly. */
export const envErrors: readonly string[] = errors
