import { format, formatDistanceToNow, isValid, parseISO } from "date-fns"

export function formatBytes(bytes: number | null | undefined, fractionDigits = 1): string {
  if (bytes === null || bytes === undefined || Number.isNaN(bytes)) return "—"
  if (bytes < 1024) return `${bytes} B`
  const units = ["KB", "MB", "GB", "TB"]
  let value = bytes / 1024
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit += 1
  }
  return `${value.toFixed(value >= 100 ? 0 : fractionDigits)} ${units[unit]}`
}

function toDate(value: string | null | undefined): Date | null {
  if (!value) return null
  const date = parseISO(value)
  return isValid(date) ? date : null
}

export function formatDate(value: string | null | undefined): string {
  const date = toDate(value)
  return date ? format(date, "d MMM yyyy") : "—"
}

export function formatDateTime(value: string | null | undefined): string {
  const date = toDate(value)
  return date ? format(date, "d MMM yyyy, HH:mm") : "—"
}

export function formatRelative(value: string | null | undefined): string {
  const date = toDate(value)
  return date ? formatDistanceToNow(date, { addSuffix: true }) : "—"
}

export function initials(name: string | null | undefined): string {
  if (!name) return "A"
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const letters = parts.length > 1 ? [parts[0][0], parts[parts.length - 1][0]] : [parts[0]?.[0]]
  return letters.filter(Boolean).join("").toUpperCase() || "A"
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`
}

function titleCase(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
}

/**
 * Preview of the title the backend generates when none is sent
 * (PortfolioVideo::titleFromFilename → Str::headline). The server's value is authoritative.
 */
export function titleFromFilename(filename: string, fallback = "Untitled Video"): string {
  const base = filename.split(/[\\/]/).pop()?.replace(/\.[^.]+$/, "") ?? ""
  const cleaned = base.replace(/[^\p{L}\p{N}]+/gu, " ").replace(/\s+/g, " ").trim()
  if (!cleaned) return fallback
  const words = cleaned.split(" ")
  const parts = words.length > 1 ? words : cleaned.split(/(?=\p{Lu}\p{Ll})|(?<=\p{Ll})(?=\p{Lu})/u)
  return parts.map(titleCase).join(" ").slice(0, 255)
}
