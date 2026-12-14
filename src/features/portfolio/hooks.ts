import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { api, getErrorMessage } from "@/api"
import { queryKeys } from "@/api/query-keys"
import type { PortfolioFilters, PortfolioVideo, VideoUpdatePayload } from "@/api/types"

export function usePortfolio(filters: PortfolioFilters) {
  return useQuery({
    queryKey: queryKeys.portfolio.list(filters),
    queryFn: () => api.portfolio.list(filters),
    placeholderData: keepPreviousData,
  })
}

export function useInvalidatePortfolio() {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.portfolio.all })
    void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
  }
}

export function useUpdateVideo() {
  const invalidate = useInvalidatePortfolio()
  return useMutation({
    mutationFn: ({ id, payload, onProgress }: { id: number; payload: VideoUpdatePayload; onProgress?: (p: number) => void; successMessage?: string }) =>
      api.portfolio.update(id, payload, { onProgress }),
    onSuccess: (video, variables) => {
      invalidate()
      toast.success(variables.successMessage ?? "Video updated", { description: video.title })
    },
    onError: (error) => toast.error("Couldn't update the video", { description: getErrorMessage(error) }),
  })
}

export function useToggleFeatured() {
  const invalidate = useInvalidatePortfolio()
  return useMutation({
    mutationFn: (video: PortfolioVideo) => api.portfolio.setFeatured(video.id, !video.is_featured),
    onSuccess: (video) => {
      invalidate()
      if (video.is_featured && !video.is_published) {
        toast.success("Marked as featured", { description: "It will appear on the homepage once published." })
      } else {
        toast.success(video.is_featured ? "Marked as featured" : "Removed from featured", { description: video.title })
      }
    },
    onError: (error) => toast.error("Couldn't update featured status", { description: getErrorMessage(error) }),
  })
}

export function useTogglePublished() {
  const invalidate = useInvalidatePortfolio()
  return useMutation({
    mutationFn: (video: PortfolioVideo) => api.portfolio.setPublished(video.id, !video.is_published),
    onSuccess: (video) => {
      invalidate()
      toast.success(video.is_published ? "Video published" : "Video unpublished", { description: video.title })
    },
    onError: (error) => toast.error("Couldn't update publication status", { description: getErrorMessage(error) }),
  })
}

export function useDeleteVideo() {
  const invalidate = useInvalidatePortfolio()
  return useMutation({
    mutationFn: (video: PortfolioVideo) => api.portfolio.remove(video.id),
    onSuccess: (_, video) => {
      invalidate()
      toast.success("Video deleted", { description: video.title })
    },
    onError: (error) => toast.error("Couldn't delete the video", { description: getErrorMessage(error) }),
  })
}

export function useReorderVideos() {
  const queryClient = useQueryClient()
  const key = queryKeys.portfolio.list({})
  return useMutation({
    mutationFn: (ordered: PortfolioVideo[]) => api.portfolio.reorder(ordered.map((v) => v.id)),
    onMutate: async (ordered) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<PortfolioVideo[]>(key)
      queryClient.setQueryData(key, ordered.map((v, i) => ({ ...v, sort_order: i + 1 })))
      return { previous }
    },
    onError: (error, _ordered, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous)
      toast.error("Couldn't save the new order", { description: getErrorMessage(error) })
    },
    onSuccess: (videos) => {
      queryClient.setQueryData(key, videos)
      toast.success("Portfolio order saved")
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.portfolio.all, refetchType: "none" })
    },
  })
}
