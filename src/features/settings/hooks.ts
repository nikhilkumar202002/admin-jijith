import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { queryKeys } from "@/api/query-keys"
import { settingsApi } from "@/api/settings.api"
import type { ContactPayload, SiteSettings } from "@/types"
import { getErrorMessage } from "@/utils/api-error"

export function useSiteSettings() {
  return useQuery({ queryKey: queryKeys.settings, queryFn: ({ signal }) => settingsApi.get(signal) })
}

function useSettingsCache() {
  const queryClient = useQueryClient()
  return (settings: SiteSettings) => {
    queryClient.setQueryData(queryKeys.settings, settings)
    void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
  }
}

/** Errors are handled by the form so field messages land next to the inputs. */
export function useUpdateContact() {
  const update = useSettingsCache()
  return useMutation({
    mutationFn: (payload: ContactPayload) => settingsApi.updateContact(payload),
    onSuccess: ({ data, message }) => {
      update(data)
      toast.success(message || "Contact details updated", { description: "Your website now shows the new details." })
    },
  })
}

export function useUploadCv() {
  const update = useSettingsCache()
  return useMutation({
    mutationFn: ({ file, onProgress, signal }: { file: File; onProgress: (p: number) => void; signal?: AbortSignal }) =>
      settingsApi.uploadCv(file, { onProgress, signal }),
    onSuccess: ({ data, message }) => {
      update(data)
      toast.success(message || "CV uploaded")
    },
    onError: (error) => toast.error("Couldn't upload the CV", { description: getErrorMessage(error) }),
  })
}

export function useRemoveCv() {
  const update = useSettingsCache()
  return useMutation({
    mutationFn: () => settingsApi.removeCv(),
    onSuccess: ({ data, message }) => {
      update(data)
      toast.success(message || "CV removed", { description: "Visitors can no longer download your CV." })
    },
    onError: (error) => toast.error("Couldn't remove the CV", { description: getErrorMessage(error) }),
  })
}
