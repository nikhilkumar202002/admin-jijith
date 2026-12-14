/**
 * DEVELOPMENT-ONLY in-memory mock database.
 *
 * Lazily initialised (no top-level side effects) so it is fully tree-shaken from
 * production builds. Data lives in memory only and resets on page reload.
 * Object URLs created for "uploaded" files exist only in this browser tab.
 */
import type { AdminUser, PortfolioVideo, Service, SiteSettings } from "@/api/types"
import { daysAgo, mockArtwork } from "@/mocks/utils"

export const MOCK_CREDENTIALS = {
  email: "admin@example.test",
  password: "mock-password",
} as const

interface MockState {
  user: AdminUser
  password: string
  services: Service[]
  videos: PortfolioVideo[]
  settings: SiteSettings
  /** Object URLs owned by the mock store, keyed by the URL. Revoked when replaced/deleted. */
  objectUrls: Set<string>
  nextServiceId: number
  nextVideoId: number
}

const SERVICE_SEED: Array<[string, string, string[], boolean, boolean]> = [
  ["Video Editing", "Story-driven editing for brand films, commercials, documentaries and social content — from rough cut to final master.", ["Narrative-led cutting and pacing", "Colour correction and grading", "Sound design and audio clean-up", "Delivery in every platform format"], true, true],
  ["Motion Graphics", "Animated titles, explainers and branded motion systems that bring ideas and data to life.", ["2D animation and kinetic typography", "Logo animation and stings", "Explainer and product videos"], true, true],
  ["Graphic Design", "Clean, purposeful design for print and digital — campaigns, posters, presentations and more.", ["Campaign and poster design", "Presentation and pitch decks", "Print-ready artwork"], true, false],
  ["Brand Identity", "Visual identities that are distinctive, consistent and built to scale across every touchpoint.", ["Logo and wordmark design", "Colour and typography systems", "Brand guidelines"], true, true],
  ["Social Media Content", "Scroll-stopping reels, carousels and short-form video crafted for each platform.", ["Reels and short-form edits", "Carousel and story templates", "Content calendars"], false, false],
  ["Photography Retouching", "High-end retouching and compositing for product, portrait and campaign imagery.", [], true, false],
]

const VIDEO_SEED: Array<[string, number, boolean, boolean, boolean, number]> = [
  // title, size MB, featured, published, has thumbnail, days ago
  ["Monsoon — Brand Film", 84.2, true, true, true, 1],
  ["Studio Reel 2026", 96.5, true, true, true, 3],
  ["Coffee Roasters Launch Teaser", 42.7, false, true, true, 6],
  ["Kinetic Type Experiment", 18.4, true, false, true, 8],
  ["Product Explainer — Fintech App", 61.9, false, true, false, 12],
  ["Wedding Highlights Edit", 77.3, false, false, true, 15],
  ["Festival Aftermovie", 92.1, false, true, true, 21],
  ["Logo Animation Pack", 9.8, false, true, true, 28],
  ["Documentary Trailer — Coastline", 55.6, false, false, false, 35],
]

function seed(): MockState {
  const services: Service[] = SERVICE_SEED.map(([name, description, keyPoints, active, hasImage], index) => ({
    id: index + 1,
    name,
    slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    description,
    image_url: hasImage ? mockArtwork(index + 2) : null,
    key_points: keyPoints,
    sort_order: index + 1,
    is_active: active,
    created_at: daysAgo(60 - index * 5),
    updated_at: daysAgo(index * 3, index),
  }))

  const videos: PortfolioVideo[] = VIDEO_SEED.map(([title, mb, featured, published, thumb, age], index) => ({
    id: index + 1,
    title,
    video_url: null,
    thumbnail_url: thumb ? mockArtwork(index + 1) : null,
    file_size: Math.round(mb * 1024 * 1024),
    mime_type: index % 4 === 3 ? "video/webm" : "video/mp4",
    is_featured: featured,
    is_published: published,
    sort_order: index + 1,
    created_at: daysAgo(age, index),
    updated_at: daysAgo(Math.max(0, age - 1), index),
  }))

  return {
    user: { id: 1, name: "Jijith R. Nair", email: MOCK_CREDENTIALS.email },
    password: MOCK_CREDENTIALS.password,
    services,
    videos,
    settings: {
      id: 1,
      phone: "+91 98765 43210",
      email: "hello@example.test",
      cv_url: null,
      created_at: daysAgo(90),
      updated_at: daysAgo(4),
    },
    objectUrls: new Set(),
    nextServiceId: services.length + 1,
    nextVideoId: videos.length + 1,
  }
}

let state: MockState | null = null

export function db(): MockState {
  state ??= seed()
  return state
}

export function createObjectUrl(file: Blob): string {
  const url = URL.createObjectURL(file)
  db().objectUrls.add(url)
  return url
}

export function releaseObjectUrl(url: string | null | undefined): void {
  if (url && db().objectUrls.has(url)) {
    URL.revokeObjectURL(url)
    db().objectUrls.delete(url)
  }
}

export function clone<T>(value: T): T {
  return structuredClone(value)
}
