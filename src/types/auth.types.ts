/** UserResource */
export interface AdminUser {
  id: number
  name: string
  email: string
}

export interface LoginPayload {
  email: string
  password: string
}

/** POST /admin/login → data */
export interface LoginResult {
  user: AdminUser
  token: string
  token_type: "Bearer"
  /** Seconds until the token expires (SANCTUM_TOKEN_EXPIRATION × 60). */
  expires_in: number
}

/** POST /admin/change-password (ChangePasswordRequest). */
export interface ChangePasswordPayload {
  current_password: string
  password: string
  password_confirmation: string
}
