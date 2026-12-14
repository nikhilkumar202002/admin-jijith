/**
 * DEVELOPMENT-ONLY helpers for the mock API. Never imported by production code paths.
 */
import { ApiError } from "@/api/errors"

export function delay(ms = 350 + Math.random() * 300, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new ApiError("The request was cancelled.", -1))
    const timer = window.setTimeout(resolve, ms)
    signal?.addEventListener(
      "abort",
      () => {
        window.clearTimeout(timer)
        reject(new ApiError("The request was cancelled.", -1))
      },
      { once: true },
    )
  })
}

export function nowIso(): string {
  return new Date().toISOString()
}

export function daysAgo(days: number, hours = 0): string {
  return new Date(Date.now() - days * 86_400_000 - hours * 3_600_000).toISOString()
}

export function notFound(entity: string): ApiError {
  return new ApiError(`${entity} not found.`, 404)
}

export function validationError(field: string, message: string): ApiError {
  return new ApiError(message, 422, { [field]: [message] })
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
}

/** Simulate an upload whose progress advances at a fixed mock throughput. */
export async function simulateUpload(bytes: number, onProgress?: (percent: number) => void, signal?: AbortSignal): Promise<void> {
  const bytesPerSecond = 18 * 1024 * 1024
  const totalMs = Math.max(900, Math.min(7000, (bytes / bytesPerSecond) * 1000))
  const steps = 20
  for (let step = 1; step <= steps; step += 1) {
    await delay(totalMs / steps, signal)
    onProgress?.(Math.round((step / steps) * 100))
  }
}

/** Abstract, neutral artwork (SVG data URI) used as mock image/thumbnail content. */
export function mockArtwork(seed: number, label?: string): string {
  const palettes = [
    ["#18181b", "#3f3f46", "#d4ff3f"],
    ["#1e293b", "#334155", "#94a3b8"],
    ["#292524", "#57534e", "#fbbf24"],
    ["#0f172a", "#1d4ed8", "#93c5fd"],
    ["#1c1917", "#7c2d12", "#fdba74"],
    ["#052e16", "#166534", "#bbf7d0"],
    ["#27272a", "#52525b", "#e4e4e7"],
    ["#312e81", "#4338ca", "#c7d2fe"],
  ]
  const [bg, mid, accent] = palettes[seed % palettes.length]
  const cx = 120 + ((seed * 53) % 320)
  const cy = 80 + ((seed * 31) % 160)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360"><rect width="640" height="360" fill="${bg}"/><circle cx="${cx}" cy="${cy}" r="150" fill="${mid}" opacity="0.7"/><rect x="${(seed * 97) % 420}" y="${200 + (seed % 3) * 20}" width="220" height="10" rx="5" fill="${accent}" opacity="0.85"/><rect x="40" y="300" width="${120 + ((seed * 17) % 200)}" height="6" rx="3" fill="#ffffff" opacity="0.25"/>${label ? `<text x="40" y="60" font-family="Inter, sans-serif" font-size="22" font-weight="600" fill="#ffffff" opacity="0.85">${label}</text>` : ""}</svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}
