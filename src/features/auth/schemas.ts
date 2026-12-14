import { z } from "zod"

import { LIMITS } from "@/config/limits"

export const loginSchema = z.object({
  email: z.string().trim().min(1, "Enter your email address.").max(255).email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password.").max(255),
})

export type LoginValues = z.infer<typeof loginSchema>

/**
 * Mirrors ChangePasswordRequest: Password::min(12)->letters()->mixedCase()->numbers()->symbols().
 * The regular expressions match those used by Laravel's Password rule.
 */
export const PASSWORD_REQUIREMENTS = [
  { id: "length", label: `At least ${LIMITS.password.min} characters`, test: (v: string) => [...v].length >= LIMITS.password.min },
  { id: "case", label: "Upper and lowercase letters", test: (v: string) => /\p{Lu}/u.test(v) && /\p{Ll}/u.test(v) },
  { id: "number", label: "At least one number", test: (v: string) => /\p{N}/u.test(v) },
  { id: "symbol", label: "At least one symbol (e.g. ! @ # ?)", test: (v: string) => /\p{Z}|\p{S}|\p{P}/u.test(v) },
] as const

export const changePasswordSchema = z
  .object({
    current_password: z.string().min(1, "Enter your current password."),
    password: z
      .string()
      .max(LIMITS.password.max)
      .refine((v) => PASSWORD_REQUIREMENTS.every((r) => r.test(v)), "The new password does not meet all requirements."),
    password_confirmation: z.string().min(1, "Confirm your new password."),
  })
  .refine((v) => v.password === v.password_confirmation, {
    path: ["password_confirmation"],
    message: "The passwords do not match.",
  })
  .refine((v) => !v.current_password || v.password !== v.current_password, {
    path: ["password"],
    message: "The new password must be different from the current password.",
  })

export type ChangePasswordValues = z.infer<typeof changePasswordSchema>
