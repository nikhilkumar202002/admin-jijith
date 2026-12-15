import { z } from "zod"

import { LIMITS } from "@/config/limits"

/** Mirrors UpdatePortfolioRequest. */
export const editVideoSchema = z.object({
  title: z.string().trim().min(1, "Enter a title.").max(LIMITS.video.titleMax, `Use ${LIMITS.video.titleMax} characters or fewer.`),
  category_id: z.number().int().nullable(),
  video: z.instanceof(File).nullable(),
  /** Image items only: a replacement image. */
  image: z.instanceof(File).nullable(),
  thumbnail: z.instanceof(File).nullable(),
  remove_thumbnail: z.boolean(),
  is_featured: z.boolean(),
  is_published: z.boolean(),
})

export type EditVideoValues = z.infer<typeof editVideoSchema>
