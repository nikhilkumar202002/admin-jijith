import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { api, getErrorMessage } from "@/api"
import { queryKeys } from "@/api/query-keys"
import type { Service, ServiceFilters, ServiceWritePayload } from "@/api/types"

export function useServices(filters: ServiceFilters) {
  return useQuery({
    queryKey: queryKeys.services.list(filters),
    queryFn: () => api.services.list(filters),
    placeholderData: keepPreviousData,
  })
}

export function useService(id: number | null) {
  return useQuery({
    queryKey: queryKeys.services.detail(id ?? 0),
    queryFn: () => api.services.get(id as number),
    enabled: id !== null && Number.isFinite(id),
  })
}

function useInvalidateServices() {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.services.all })
    void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
  }
}

export function useSaveService(id: number | null) {
  const invalidate = useInvalidateServices()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: ServiceWritePayload) => (id ? api.services.update(id, payload) : api.services.create(payload)),
    onSuccess: (service) => {
      queryClient.setQueryData(queryKeys.services.detail(service.id), service)
      invalidate()
      toast.success(id ? "Service updated" : "Service created", { description: service.name })
    },
  })
}

export function useDeleteService() {
  const invalidate = useInvalidateServices()
  return useMutation({
    mutationFn: (service: Service) => api.services.remove(service.id),
    onSuccess: (_, service) => {
      invalidate()
      toast.success("Service deleted", { description: service.name })
    },
    onError: (error) => toast.error("Couldn't delete the service", { description: getErrorMessage(error) }),
  })
}

export function useToggleServiceActive() {
  const invalidate = useInvalidateServices()
  return useMutation({
    mutationFn: (service: Service) => api.services.setActive(service.id, !service.is_active),
    onSuccess: (service) => {
      invalidate()
      toast.success(service.is_active ? "Service activated" : "Service deactivated", { description: service.name })
    },
    onError: (error) => toast.error("Couldn't update the status", { description: getErrorMessage(error) }),
  })
}

/** Optimistic reorder of the complete, unfiltered list. */
export function useReorderServices() {
  const queryClient = useQueryClient()
  const key = queryKeys.services.list({})
  return useMutation({
    mutationFn: (ordered: Service[]) => api.services.reorder(ordered.map((s) => s.id)),
    onMutate: async (ordered) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<Service[]>(key)
      queryClient.setQueryData(key, ordered.map((s, i) => ({ ...s, sort_order: i + 1 })))
      return { previous }
    },
    onError: (error, _ordered, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous)
      toast.error("Couldn't save the new order", { description: getErrorMessage(error) })
    },
    onSuccess: (services) => {
      queryClient.setQueryData(key, services)
      toast.success("Display order saved")
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.services.all, refetchType: "none" })
    },
  })
}
