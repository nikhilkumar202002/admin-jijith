export const ROUTES = {
  root: "/",
  login: "/login",
  dashboard: "/dashboard",
  services: "/services",
  serviceCreate: "/services/create",
  serviceEdit: (id: number | string) => `/services/${id}/edit`,
  serviceEditPattern: "/services/:id/edit",
  portfolio: "/portfolio",
  portfolioCategories: "/portfolio/categories",
  settings: "/settings",
  account: "/account",
} as const

export const CHANGE_PASSWORD_ANCHOR = "change-password"
