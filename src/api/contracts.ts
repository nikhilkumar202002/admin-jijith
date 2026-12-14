import type {
  AdminUser,
  ChangePasswordPayload,
  ContactPayload,
  DashboardOverview,
  LoginPayload,
  LoginResult,
  PortfolioFilters,
  PortfolioVideo,
  Service,
  ServiceFilters,
  ServiceWritePayload,
  SiteSettings,
  UploadOptions,
  VideoUpdatePayload,
  VideoUploadPayload,
} from "@/api/types"

/**
 * Interfaces implemented by both the HTTP modules (src/api/http) and the
 * development mock modules (src/mocks). UI code depends only on these.
 */
export interface AuthApi {
  login(payload: LoginPayload): Promise<LoginResult>
  me(): Promise<AdminUser>
  logout(): Promise<void>
  /** Resolves with the server message. All tokens are revoked on success. */
  changePassword(payload: ChangePasswordPayload): Promise<string>
}

export interface DashboardApi {
  overview(): Promise<DashboardOverview>
}

export interface ServicesApi {
  list(filters?: ServiceFilters): Promise<Service[]>
  get(id: number): Promise<Service>
  create(payload: ServiceWritePayload): Promise<Service>
  update(id: number, payload: ServiceWritePayload): Promise<Service>
  remove(id: number): Promise<void>
  setActive(id: number, isActive: boolean): Promise<Service>
  /** Full ordered list of ids → updated ordered list. */
  reorder(ids: number[]): Promise<Service[]>
}

export interface PortfolioApi {
  list(filters?: PortfolioFilters): Promise<PortfolioVideo[]>
  get(id: number): Promise<PortfolioVideo>
  upload(payload: VideoUploadPayload, options?: UploadOptions): Promise<PortfolioVideo>
  update(id: number, payload: VideoUpdatePayload, options?: UploadOptions): Promise<PortfolioVideo>
  remove(id: number): Promise<void>
  setFeatured(id: number, isFeatured: boolean): Promise<PortfolioVideo>
  setPublished(id: number, isPublished: boolean): Promise<PortfolioVideo>
  reorder(ids: number[]): Promise<PortfolioVideo[]>
}

export interface SettingsApi {
  get(): Promise<SiteSettings>
  updateContact(payload: ContactPayload): Promise<SiteSettings>
  uploadCv(file: File, options?: UploadOptions): Promise<SiteSettings>
  removeCv(): Promise<SiteSettings>
  /** Public download link for the current CV, or null when none exists. */
  cvDownloadUrl(settings: SiteSettings): string | null
}

export interface CmsApi {
  auth: AuthApi
  dashboard: DashboardApi
  services: ServicesApi
  portfolio: PortfolioApi
  settings: SettingsApi
}
