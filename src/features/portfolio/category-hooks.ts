import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { portfolioCategoriesApi } from "@/api/portfolio-categories.api"
import { queryKeys } from "@/api/query-keys"
import type { PortfolioCategory } from "@/types"
import { ApiError, getErrorMessage } from "@/utils/api-error"

export function usePortfolioCategories() {
  return useQuery({
    queryKey: queryKeys.portfolioCategories,
    queryFn: ({ signal }) => portfolioCategoriesApi.list(signal),
  })
}

/**
 * Category changes also change what videos show (names, uncategorised after a delete),
 * so the portfolio lists are refreshed too.
 */
function useInvalidateCategories() {
  const queryClient = useQueryClient()
  return ({ videos = true }: { videos?: boolean } = {}) => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.portfolioCategories })
    if (videos) void queryClient.invalidateQueries({ queryKey: queryKeys.portfolio.all })
  }
}

/** Errors are handled by the form so the message stays next to the input. */
export function useCreateCategory() {
  const invalidate = useInvalidateCategories()
  return useMutation({
    mutationFn: (name: string) => portfolioCategoriesApi.create(name),
    onSuccess: ({ data, message }) => {
      invalidate({ videos: false })
      toast.success(message || "Category created", { description: data.name })
    },
  })
}

/** Errors are handled by the inline rename form. */
export function useRenameCategory() {
  const invalidate = useInvalidateCategories()
  return useMutation({
    mutationFn: ({ id, name }: { id: number; name: string }) => portfolioCategoriesApi.rename(id, name),
    onSuccess: ({ data, message }) => {
      invalidate()
      toast.success(message || "Category renamed", { description: data.name })
    },
  })
}

export function useDeleteCategory() {
  const invalidate = useInvalidateCategories()
  return useMutation({
    mutationFn: (category: PortfolioCategory) => portfolioCategoriesApi.remove(category.id),
    onSuccess: (message, category) => {
      invalidate()
      toast.success(message || "Category deleted", { description: category.name })
    },
    onError: (error) => toast.error("Couldn't delete the category", { description: getErrorMessage(error) }),
  })
}

/** Optimistic; a 422 means the list changed elsewhere (every id must be sent once): roll back and refetch. */
export function useReorderCategories() {
  const queryClient = useQueryClient()
  const key = queryKeys.portfolioCategories
  return useMutation({
    mutationFn: (ordered: PortfolioCategory[]) => portfolioCategoriesApi.reorder(ordered.map((c) => c.id)),
    onMutate: async (ordered) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<PortfolioCategory[]>(key)
      queryClient.setQueryData(key, ordered.map((c, i) => ({ ...c, sort_order: i + 1 })))
      return { previous }
    },
    onError: (error, _ordered, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous)
      if (error instanceof ApiError && error.isValidation) {
        toast.error("The categories changed since they were loaded", { description: "We reloaded the latest order. Please try again." })
      } else {
        toast.error("Couldn't save the new order", { description: getErrorMessage(error) })
      }
      void queryClient.invalidateQueries({ queryKey: key })
    },
    onSuccess: ({ data, message }) => {
      queryClient.setQueryData(key, data)
      toast.success(message || "Category order saved")
    },
  })
}
