/** DEVELOPMENT-ONLY mock authentication. Excluded from production builds (see src/api/index.ts). */
import type { AuthApi } from "@/api/contracts"
import { ApiError } from "@/api/errors"
import { clone, db } from "@/mocks/db"
import { delay, validationError } from "@/mocks/utils"
import { PASSWORD_REQUIREMENTS } from "@/features/auth/schemas"
import { readStorage, storageKeys } from "@/lib/storage"


export const mockAuthApi: AuthApi = {
  async login({ email, password }) {
    await delay(600)
    const state = db()
    if (email.trim().toLowerCase() !== state.user.email || password !== state.password) {
      throw new ApiError("Invalid email or password.", 401)
    }
    return {
      user: clone(state.user),
      token: `mock-token-${crypto.randomUUID()}`,
      token_type: "Bearer",
      expires_in: 1440 * 60,
    }
  },
  async me() {
    await delay(250)
    const token = readStorage(storageKeys.authToken)
    if (!token?.startsWith("mock-token-")) throw new ApiError("Unauthenticated.", 401)
    return clone(db().user)
  },
  async logout() {
    await delay(200)
  },
  async changePassword({ current_password, password, password_confirmation }) {
    await delay(700)
    const state = db()
    if (current_password !== state.password) throw validationError("current_password", "The current password is incorrect.")
    if (password !== password_confirmation) throw validationError("password", "The password field confirmation does not match.")
    if (password === current_password) throw validationError("password", "The new password must be different from the current password.")
    if (!PASSWORD_REQUIREMENTS.every((rule) => rule.test(password))) throw validationError("password", "The password does not meet the requirements.")
    state.password = password
    return "Password changed successfully. Please log in again."
  },
}
