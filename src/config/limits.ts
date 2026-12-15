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
  category: {
    /** StorePortfolioCategoryRequest. */
    nameMax: 100,
  },
  video: {
    titleMax: 255,
    /** Per video file (single asset). */
    maxBytes: 20 * MB,
    maxFiles: 10,
    /** Total request size of the backend bulk endpoint (BulkVideoUploadRequest). */
    maxBulkBytes: 200 * MB,
    /** Upload requests (single files or bulk batches) running at the same time. */
    concurrency: 2,
    accept: {
      "video/mp4": [".mp4"],
      "video/webm": [".webm"],
    },
    thumbnailMaxBytes: 5 * MB,
  },
  /** Portfolio image items (config portfolio.images). JPG/PNG are stored as WebP by the server. */
  image: {
    maxBytes: 2 * MB,
    /** Max width and height in pixels. */
    maxDimension: 6000,
    accept: {
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"],
      "image/webp": [".webp"],
    },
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
