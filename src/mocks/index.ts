/**
 * DEVELOPMENT-ONLY mock API. Selected in src/api/index.ts only when
 * `import.meta.env.DEV && VITE_API_MODE === "mock"`, so it never ships in production.
 */
import type { CmsApi } from "@/api/contracts"
import { mockAuthApi } from "@/mocks/auth"
import { mockDashboardApi } from "@/mocks/dashboard"
import { mockPortfolioApi } from "@/mocks/portfolio"
import { mockServicesApi } from "@/mocks/services"
import { mockSettingsApi } from "@/mocks/settings"

export { MOCK_CREDENTIALS } from "@/mocks/db"

export const mockApi: CmsApi = {
  auth: mockAuthApi,
  dashboard: mockDashboardApi,
  services: mockServicesApi,
  portfolio: mockPortfolioApi,
  settings: mockSettingsApi,
}
