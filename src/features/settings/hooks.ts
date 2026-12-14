import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { api, getErrorMessage } from "@/api"
import { queryKeys } from "@/api/query-keys"
import type { ContactPayload, SiteSettings } from "@/api/types"

export function useSiteSettings() {
  return useQuery({ queryKey: queryKeys.settings, queryFn: () => api.settings.get() })
}

function useSettingsCache() {
  const queryClient = useQueryClient()
  return (settings: SiteSettings) => {
    queryClient.setQueryData(queryKeys.settings, settings)
    void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
  }
}

export function useUpdateContact() {
  const update = useSettingsCache()
  return useMutation({
    mutationFn: (payload: ContactPayload) => api.settings.updateContact(payload),
    onSuccess: (settings) => {
      update(settings)
      toast.success("Contact details updated", { description: "Your website now shows the new details." })
    },
  })
}

export function useUploadCv() {
  const update = useSettingsCache()
  return useMutation({
    mutationFn: ({ file, onProgress }: { file: File; onProgress: (p: number) => void }) => api.settings.uploadCv(file, { onProgress }),
    onSuccess: (settings) => {
      update(settings)
      toast.success("CV uploaded")
    },
    onError: (error) => toast.error("Couldn't upload the CV", { description: getErrorMessage(error) }),
  })
}

export function useRemoveCv() {
  const update = useSettingsCache()
  return useMutation({
    mutationFn: () => api.settings.removeCv(),
    onSuccess: (settings) => {
      update(settings)
      toast.success("CV removed", { description: "Visitors can no longer download your CV." })
    },
    onError: (error) => toast.error("Couldn't remove the CV", { description: getErrorMessage(error) }),
  })
}
