import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { queryKeys } from "@/api/query-keys"
import { servicesApi } from "@/api/services.api"
import type { Service, ServiceFilters, ServiceWritePayload } from "@/types"
import { ApiError, getErrorMessage } from "@/utils/api-error"

export function useServices(filters: ServiceFilters) {
  return useQuery({
    queryKey: queryKeys.services.list(filters),
    queryFn: ({ signal }) => servicesApi.list(filters, signal),
    placeholderData: keepPreviousData,
  })
}

export function useService(id: number | null) {
  return useQuery({
    queryKey: queryKeys.services.detail(id ?? 0),
    queryFn: ({ signal }) => servicesApi.get(id as number, signal),
    enabled: id !== null && Number.isFinite(id),
    // A missing record will not appear by retrying.
    retry: (count, error) => !(error instanceof ApiError && error.kind === "not-found") && count < 2,
  })
}

/** Lists + dashboard counts; the detail cache is written directly from the response. */
function useServicesCache() {
  const queryClient = useQueryClient()
  return {
    put(service: Service) {
      queryClient.setQueryData(queryKeys.services.detail(service.id), service)
    },
    drop(id: number) {
      queryClient.removeQueries({ queryKey: queryKeys.services.detail(id) })
    },
    invalidate() {
      void queryClient.invalidateQueries({ queryKey: queryKeys.services.lists })
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
    },
  }
}

/** Errors are handled by the form (field mapping keeps the user's input). */
export function useSaveService(id: number | null) {
  const cache = useServicesCache()
  return useMutation({
    mutationFn: (payload: ServiceWritePayload) => (id ? servicesApi.update(id, payload) : servicesApi.create(payload)),
    onSuccess: ({ data, message }) => {
      cache.put(data)
      cache.invalidate()
      toast.success(message || (id ? "Service updated" : "Service created"), { description: data.name })
    },
  })
}

/** Not optimistic: the row disappears only after the server confirms. */
export function useDeleteService() {
  const cache = useServicesCache()
  return useMutation({
    mutationFn: (service: Service) => servicesApi.remove(service.id),
    onSuccess: (message, service) => {
      cache.drop(service.id)
      cache.invalidate()
      toast.success(message || "Service deleted", { description: service.name })
    },
    onError: (error) => toast.error("Couldn't delete the service", { description: getErrorMessage(error) }),
  })
}

export function useToggleServiceActive() {
  const cache = useServicesCache()
  return useMutation({
    mutationFn: (service: Service) => servicesApi.setActive(service.id, !service.is_active),
    onSuccess: ({ data, message }) => {
      cache.put(data)
      cache.invalidate()
      toast.success(message || (data.is_active ? "Service activated" : "Service deactivated"), { description: data.name })
    },
    onError: (error) => toast.error("Couldn't update the status", { description: getErrorMessage(error) }),
  })
}

/**
 * Optimistic reorder of the complete, unfiltered list. The backend requires every id
 * exactly once; a 422 means our list was stale, so we roll back and refetch.
 */
export function useReorderServices() {
  const queryClient = useQueryClient()
  const key = queryKeys.services.list({})
  return useMutation({
    mutationFn: (ordered: Service[]) => servicesApi.reorder(ordered.map((s) => s.id)),
    onMutate: async (ordered) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<Service[]>(key)
      queryClient.setQueryData(key, ordered.map((s, i) => ({ ...s, sort_order: i + 1 })))
      return { previous }
    },
    onError: (error, _ordered, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous)
      if (error instanceof ApiError && error.isValidation) {
        toast.error("The list changed since it was loaded", { description: "We reloaded the latest order. Please try again." })
      } else {
        toast.error("Couldn't save the new order", { description: getErrorMessage(error) })
      }
    },
    onSuccess: ({ data, message }) => {
      queryClient.setQueryData(key, data)
      toast.success(message || "Display order saved")
    },
    onSettled: (_data, error) => {
      // Other filtered lists are now stale; the unfiltered one is exact unless it failed.
      void queryClient.invalidateQueries({ queryKey: queryKeys.services.lists, refetchType: error ? "active" : "none" })
    },
  })
}
