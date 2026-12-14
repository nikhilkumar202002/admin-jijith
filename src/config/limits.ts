/**
 * Upload and field limits. Values mirror the Laravel validation rules
 * (FormRequests + config/portfolio.php) so the UI rejects files the API would reject.
 */
const MB = 1024 * 1024

export const LIMITS = {
  service: {
    nameMax: 255,
    descriptionMax: 10_000,
    keyPointMax: 255,
    keyPointsMax: 50,
    imageMaxBytes: 5 * MB,
    imageAccept: {
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"],
      "image/webp": [".webp"],
    },
  },
  video: {
    titleMax: 255,
    maxBytes: 100 * MB,
    maxFiles: 10,
    /** Total request size of the backend bulk endpoint. The queue uploads files individually. */
    maxBulkBytes: 200 * MB,
    concurrency: 3,
    accept: {
      "video/mp4": [".mp4"],
      "video/webm": [".webm"],
    },
    thumbnailMaxBytes: 5 * MB,
  },
  cv: {
    maxBytes: 10 * MB,
    accept: { "application/pdf": [".pdf"] },
  },
  settings: {
    phoneMax: 30,
    emailMax: 255,
  },
  password: {
    min: 12,
    max: 255,
  },
} as const

export const IMAGE_FORMATS_LABEL = "JPG, PNG or WebP"
export const VIDEO_FORMATS_LABEL = "MP4 or WebM"
