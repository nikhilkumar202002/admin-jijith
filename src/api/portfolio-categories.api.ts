import { http } from "@/api/axios"
import { endpoints } from "@/api/endpoints"
import type { Saved } from "@/api/services.api"
import type { ApiMessageResponse, ApiResponse } from "@/types/api.types"
import type { PortfolioCategory } from "@/types/portfolio.types"

/** Admin portfolio categories (backend PortfolioCategoryController). */
export const portfolioCategoriesApi = {
  /** Every category in display order, with videos_count. */
  async list(signal?: AbortSignal): Promise<PortfolioCategory[]> {
    const { data } = await http.get<ApiResponse<PortfolioCategory[]>>(endpoints.portfolioCategories.list, { signal })
    return data.data
  },
  /** New categories are added at the end of the order. */
  async create(name: string): Promise<Saved<PortfolioCategory>> {
    const { data } = await http.post<ApiResponse<PortfolioCategory>>(endpoints.portfolioCategories.list, { name })
    return { data: data.data, message: data.message ?? "" }
  },
  /** Rename only; the slug never changes. */
  async rename(id: number, name: string): Promise<Saved<PortfolioCategory>> {
    const { data } = await http.patch<ApiResponse<PortfolioCategory>>(endpoints.portfolioCategories.detail(id), { name })
    return { data: data.data, message: data.message ?? "" }
  },
  /** Its videos are kept and become uncategorised. */
  async remove(id: number): Promise<string> {
    const { data } = await http.delete<ApiMessageResponse>(endpoints.portfolioCategories.detail(id))
    return data.message
  },
  /** Every category id exactly once → the saved order. */
  async reorder(ids: number[]): Promise<Saved<PortfolioCategory[]>> {
    const { data } = await http.patch<ApiResponse<PortfolioCategory[]>>(endpoints.portfolioCategories.reorder, { ids })
    return { data: data.data, message: data.message ?? "" }
  },
}
