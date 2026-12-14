import { z } from "zod"

import { LIMITS } from "@/config/limits"

/** Mirrors StoreServiceRequest / UpdateServiceRequest. */
export const serviceFormSchema = z.object({
  name: z.string().trim().min(1, "Enter a service name.").max(LIMITS.service.nameMax, `Use ${LIMITS.service.nameMax} characters or fewer.`),
  description: z
    .string()
    .trim()
    .min(1, "Enter a description.")
    .max(LIMITS.service.descriptionMax, `Use ${LIMITS.service.descriptionMax.toLocaleString()} characters or fewer.`),
  key_points: z
    .array(
      z.object({
        value: z.string().trim().min(1, "Key points can't be empty. Fill it in or remove it.").max(LIMITS.service.keyPointMax, `Use ${LIMITS.service.keyPointMax} characters or fewer.`),
      }),
    )
    .max(LIMITS.service.keyPointsMax, `Add up to ${LIMITS.service.keyPointsMax} key points.`),
  is_active: z.boolean(),
  image: z.instanceof(File).nullable(),
  remove_image: z.boolean(),
})

export type ServiceFormValues = z.infer<typeof serviceFormSchema>
