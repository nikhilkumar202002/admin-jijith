import { z } from "zod"

import { LIMITS } from "@/config/limits"

/**
 * Mirrors UpdateSettingsRequest: optional "+", digits, spaces, hyphens and parentheses;
 * 7–15 digits; balanced parentheses; no doubled separators.
 */
export function isPlausiblePhone(phone: string): boolean {
  const digits = (phone.match(/\d/g) ?? []).length
  if (digits < 7 || digits > 15) return false
  if (/[-\s]{2,}|\(\)|^[-)]|[-(]$/.test(phone)) return false
  let depth = 0
  for (const char of phone) {
    if (char === "(") depth += 1
    if (char === ")") depth -= 1
    if (depth < 0 || depth > 1) return false
  }
  return depth === 0
}

export const contactSchema = z.object({
  phone: z
    .string()
    .trim()
    .min(1, "Enter a mobile number.")
    .max(LIMITS.settings.phoneMax, `Use ${LIMITS.settings.phoneMax} characters or fewer.`)
    .regex(/^\+?[0-9\s\-()]+$/, "Use digits, spaces, hyphens, parentheses and an optional leading +.")
    .refine(isPlausiblePhone, "Enter a valid phone number (7–15 digits)."),
  email: z.string().trim().min(1, "Enter an email address.").max(LIMITS.settings.emailMax).email("Enter a valid email address."),
})

export type ContactValues = z.infer<typeof contactSchema>
