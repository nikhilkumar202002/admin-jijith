/** Centralised route paths. Always build links from here. */
export const ROUTES = {
  root: "/",
  login: "/login",
  dashboard: "/dashboard",
  services: "/services",
  serviceCreate: "/services/create",
  serviceEdit: (id: number | string) => `/services/${id}/edit`,
  serviceEditPattern: "/services/:id/edit",
  portfolio: "/portfolio",
  settings: "/settings",
  account: "/account",
} as const

/** Hash anchor used to jump to the change-password card. */
export const CHANGE_PASSWORD_ANCHOR = "change-password"
