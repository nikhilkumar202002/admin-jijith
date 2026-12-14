import type { PortfolioFilters, ServiceFilters } from "@/api/types"

export const queryKeys = {
  me: ["auth", "me"] as const,
  dashboard: ["dashboard"] as const,
  services: {
    all: ["services"] as const,
    list: (filters: ServiceFilters) => ["services", "list", filters] as const,
    detail: (id: number) => ["services", "detail", id] as const,
  },
  portfolio: {
    all: ["portfolio"] as const,
    list: (filters: PortfolioFilters) => ["portfolio", "list", filters] as const,
  },
  settings: ["settings"] as const,
}
