import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { portfolioApi } from "@/api/portfolio.api"
import { queryKeys } from "@/api/query-keys"
import type { PortfolioFilters, PortfolioVideo, VideoUpdatePayload } from "@/types"
import { ApiError, getErrorMessage } from "@/utils/api-error"

export function usePortfolio(filters: PortfolioFilters) {
  return useQuery({
    queryKey: queryKeys.portfolio.list(filters),
    queryFn: ({ signal }) => portfolioApi.list(filters, signal),
    placeholderData: keepPreviousData,
  })
}

/** Lists, details and dashboard counts. */
export function useInvalidatePortfolio() {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.portfolio.all })
    void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
  }
}

/** Where a video appears on the public site, from its two flags (backend README). */
export function visibilityNote(video: Pick<PortfolioVideo, "is_featured" | "is_published">): string {
  if (video.is_published && video.is_featured) return "Visible on the portfolio page and the homepage."
  if (video.is_published) return "Visible on the portfolio page."
  if (video.is_featured) return "Featured, but hidden from the website until it is published."
  return "Draft — hidden from the website."
}

/** Errors are handled by the edit form so field messages stay next to the inputs. */
export function useUpdateVideo() {
  const invalidate = useInvalidatePortfolio()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload, onProgress }: { id: number; payload: VideoUpdatePayload; onProgress?: (p: number) => void }) =>
      portfolioApi.update(id, payload, { onProgress }),
    onSuccess: ({ data, message }) => {
      queryClient.setQueryData(queryKeys.portfolio.detail(data.id), data)
      invalidate()
      toast.success(message || "Video updated", { description: data.title })
    },
  })
}

export function useToggleFeatured() {
  const invalidate = useInvalidatePortfolio()
  return useMutation({
    mutationFn: (video: PortfolioVideo) => portfolioApi.setFeatured(video.id, !video.is_featured),
    onSuccess: ({ data, message }) => {
      invalidate()
      toast.success(message || (data.is_featured ? "Video marked as featured." : "Video removed from featured."), {
        description: `${data.title} · ${visibilityNote(data)}`,
      })
    },
    onError: (error) => toast.error("Couldn't update featured status", { description: getErrorMessage(error) }),
  })
}

export function useTogglePublished() {
  const invalidate = useInvalidatePortfolio()
  return useMutation({
    mutationFn: (video: PortfolioVideo) => portfolioApi.setPublished(video.id, !video.is_published),
    onSuccess: ({ data, message }) => {
      invalidate()
      toast.success(message || (data.is_published ? "Video published." : "Video unpublished."), {
        description: `${data.title} · ${visibilityNote(data)}`,
      })
    },
    onError: (error) => toast.error("Couldn't update publication status", { description: getErrorMessage(error) }),
  })
}

/** Not optimistic: the card disappears only after the server confirms. */
export function useDeleteVideo() {
  const invalidate = useInvalidatePortfolio()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (video: PortfolioVideo) => portfolioApi.remove(video.id),
    onSuccess: (message, video) => {
      queryClient.removeQueries({ queryKey: queryKeys.portfolio.detail(video.id) })
      invalidate()
      toast.success(message || "Video deleted", { description: video.title })
    },
    onError: (error) => toast.error("Couldn't delete the video", { description: getErrorMessage(error) }),
  })
}

/**
 * Optimistic reorder of the complete, unfiltered list (drafts included). A 422 means the
 * list changed elsewhere (ids must include every video exactly once): roll back and refetch.
 */
export function useReorderVideos() {
  const queryClient = useQueryClient()
  const key = queryKeys.portfolio.list({})
  return useMutation({
    mutationFn: (ordered: PortfolioVideo[]) => portfolioApi.reorder(ordered.map((v) => v.id)),
    onMutate: async (ordered) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<PortfolioVideo[]>(key)
      queryClient.setQueryData(key, ordered.map((v, i) => ({ ...v, sort_order: i + 1 })))
      return { previous }
    },
    onError: (error, _ordered, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous)
      if (error instanceof ApiError && error.isValidation) {
        toast.error("The portfolio changed since it was loaded", { description: "We reloaded the latest order. Please try again." })
      } else {
        toast.error("Couldn't save the new order", { description: getErrorMessage(error) })
      }
    },
    onSuccess: ({ data, message }) => {
      queryClient.setQueryData(key, data)
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
      toast.success(message || "Portfolio order saved")
    },
    onSettled: (_data, error) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.portfolio.lists, refetchType: error ? "active" : "none" })
    },
  })
}
