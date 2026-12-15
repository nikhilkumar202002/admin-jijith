import type { PortfolioFilters } from "@/types/portfolio.types"
import type { ServiceFilters } from "@/types/service.types"

export const queryKeys = {
  auth: {
    me: ["auth", "me"] as const,
  },
  dashboard: ["dashboard"] as const,
  services: {
    all: ["services"] as const,
    lists: ["services", "list"] as const,
    list: (filters: ServiceFilters) => ["services", "list", filters] as const,
    detail: (id: number) => ["services", "detail", id] as const,
  },
  portfolio: {
    all: ["portfolio"] as const,
    lists: ["portfolio", "list"] as const,
    list: (filters: PortfolioFilters) => ["portfolio", "list", filters] as const,
    detail: (id: number) => ["portfolio", "detail", id] as const,
  },
  portfolioCategories: ["portfolio-categories"] as const,
  settings: ["settings"] as const,
}
