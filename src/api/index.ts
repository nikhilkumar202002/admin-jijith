import type { CmsApi } from "@/api/contracts"
import { httpAuthApi } from "@/api/http/auth"
import { httpDashboardApi } from "@/api/http/dashboard"
import { httpPortfolioApi } from "@/api/http/portfolio"
import { httpServicesApi } from "@/api/http/services"
import { httpSettingsApi } from "@/api/http/settings"
import { IS_MOCK_API } from "@/config/env"
import { mockApi } from "@/mocks"

const httpApi: CmsApi = {
  auth: httpAuthApi,
  dashboard: httpDashboardApi,
  services: httpServicesApi,
  portfolio: httpPortfolioApi,
  settings: httpSettingsApi,
}

/**
 * The single API entry point used by the UI.
 * Production builds always resolve to the HTTP modules (IS_MOCK_API is statically false).
 */
export const api: CmsApi = IS_MOCK_API ? mockApi : httpApi

export { ApiError, getErrorMessage, toApiError } from "@/api/errors"
export type * from "@/api/types"
