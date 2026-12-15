/** API paths relative to API_BASE_URL in config/env.ts (…/api/v1). Mirrors backend routes/api.php. */
export const endpoints = {
  auth: {
    login: "/admin/login",
    me: "/admin/me",
    logout: "/admin/logout",
    changePassword: "/admin/change-password",
  },
  dashboard: "/admin/dashboard",
  services: {
    list: "/admin/services",
    reorder: "/admin/services/reorder",
    detail: (id: number) => `/admin/services/${id}`,
    status: (id: number) => `/admin/services/${id}/status`,
  },
  portfolio: {
    list: "/admin/portfolio",
    reorder: "/admin/portfolio/reorder",
    bulkUpload: "/admin/portfolio/bulk-upload",
    detail: (id: number) => `/admin/portfolio/${id}`,
    featured: (id: number) => `/admin/portfolio/${id}/featured`,
    status: (id: number) => `/admin/portfolio/${id}/status`,
  },
  portfolioCategories: {
    list: "/admin/portfolio/categories",
    reorder: "/admin/portfolio/categories/reorder",
    detail: (id: number) => `/admin/portfolio/categories/${id}`,
  },
  settings: {
    show: "/admin/settings",
    cv: "/admin/settings/cv",
    /** Public download endpoint (Content-Disposition: attachment). */
    publicCvDownload: "/public/settings/cv/download",
  },
} as const
