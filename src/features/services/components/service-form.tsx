import { zodResolver } from "@hookform/resolvers/zod"
import { AlertCircle, Loader2 } from "lucide-react"
import { useState } from "react"
import { Controller, FormProvider, useForm, useWatch, type FieldPath } from "react-hook-form"
import { useNavigate } from "react-router-dom"

import { applyServerErrors, toApiError } from "@/utils/api-error"
import type { Service } from "@/types"
import { FormField } from "@/components/shared/form-field"
import { fieldDescribedBy } from "@/lib/a11y"
import { ImageUploader } from "@/components/shared/image-uploader"
import { UnsavedChangesDialog } from "@/components/shared/unsaved-changes-dialog"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { LIMITS } from "@/config/limits"
import { ROUTES } from "@/config/routes"
import { SortableKeyPoints } from "@/features/services/components/sortable-key-points"
import { useSaveService } from "@/features/services/hooks"
import { serviceFormSchema, type ServiceFormValues } from "@/features/services/schemas"
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes"

/** Laravel error keys → form paths ("key_points.2" → "key_points.2.value"). */
function mapServiceField(serverField: string): FieldPath<ServiceFormValues> | null {
  const keyPoint = /^key_points\.(\d+)$/.exec(serverField)
  if (keyPoint) return `key_points.${Number(keyPoint[1])}.value`
  if (serverField === "remove_image") return "image"
  if (serverField === "slug") return "name"
  return (["name", "description", "image", "is_active", "key_points"] as const).find((field) => field === serverField) ?? null
}

export function ServiceForm({ service }: { service?: Service }) {
  const navigate = useNavigate()
  const save = useSaveService(service?.id ?? null)
  const [formError, setFormError] = useState<string | null>(null)

  const form = useForm<ServiceFormValues>({
    resolver: zodResolver(serviceFormSchema),
    defaultValues: {
      name: service?.name ?? "",
      description: service?.description ?? "",
      key_points: (service?.key_points ?? []).map((value) => ({ value })),
      is_active: service?.is_active ?? true,
      image: null,
      remove_image: false,
    },
  })
  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = form

  const [name, description, image, removeImage] = useWatch({ control, name: ["name", "description", "image", "remove_image"] })
  const { blocker, allowNavigation } = useUnsavedChanges(isDirty && !isSubmitting)
  const existingImage = removeImage ? null : (service?.image_url ?? null)

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      await save.mutateAsync({
        name: values.name,
        description: values.description,
        key_points: values.key_points.map((p) => p.value.trim()),
        is_active: values.is_active,
        image: values.image,
        remove_image: Boolean(service) && values.remove_image && !values.image,
      })
      allowNavigation()
      navigate(ROUTES.services)
    } catch (error) {
      // Values stay in the form; the user can fix and resubmit.
      const apiError = toApiError(error)
      if (apiError.isCancelled || apiError.kind === "unauthorized") return
      if (apiError.isValidation) {
        const unmapped = applyServerErrors(apiError, setError, mapServiceField)
        setFormError(unmapped[0] ?? "Check the highlighted fields and try again.")
      } else {
        setFormError(apiError.displayMessage)
      }
    }
  })

  return (
    <FormProvider {...form}>
      <form onSubmit={onSubmit} noValidate className="pb-4">
        {formError ? (
          <Alert variant="destructive" className="mb-5">
            <AlertCircle aria-hidden />
            <AlertTitle>The service couldn't be saved</AlertTitle>
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        ) : null}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Service details</CardTitle>
                <CardDescription>The name and description visitors see on your website.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <FormField id="name" label="Service name" required error={errors.name?.message} count={name.length} maxLength={LIMITS.service.nameMax}>
                  <Input
                    id="name"
                    placeholder="e.g. Motion Graphics"
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={fieldDescribedBy("name", { error: errors.name })}
                    aria-required
                    {...register("name")}
                  />
                </FormField>
                <FormField
                  id="description"
                  label="Description"
                  required
                  error={errors.description?.message}
                  count={description.length}
                  maxLength={LIMITS.service.descriptionMax}
                  description="Describe what this service includes and who it's for."
                >
                  <Textarea
                    id="description"
                    rows={6}
                    className="min-h-36"
                    placeholder="Describe the service…"
                    aria-invalid={Boolean(errors.description)}
                    aria-describedby={fieldDescribedBy("description", { error: errors.description, description: true })}
                    aria-required
                    {...register("description")}
                  />
                </FormField>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Key points</CardTitle>
                <CardDescription>Short highlights listed with this service. Drag to change their order.</CardDescription>
              </CardHeader>
              <CardContent>
                <SortableKeyPoints />
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Service image</CardTitle>
                <CardDescription>Optional. Shown alongside the service.</CardDescription>
              </CardHeader>
              <CardContent>
                <ImageUploader
                  id="image"
                  file={image}
                  existingUrl={existingImage}
                  error={errors.image?.message}
                  onSelect={(file) => {
                    setValue("image", file, { shouldDirty: true, shouldValidate: true })
                    setValue("remove_image", false, { shouldDirty: true })
                  }}
                  onRemove={() => {
                    setValue("image", null, { shouldDirty: true })
                    if (service?.image_url) setValue("remove_image", true, { shouldDirty: true })
                  }}
                />
                {errors.image?.message ? (
                  <p id="image-error" role="alert" className="mt-2 text-caption font-medium text-destructive-text">
                    {errors.image.message}
                  </p>
                ) : null}
                {removeImage && !image ? (
                  <p className="mt-2 text-caption text-muted-foreground">The current image will be removed when you save.</p>
                ) : null}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Visibility</CardTitle>
              </CardHeader>
              <CardContent>
                <Controller
                  control={control}
                  name="is_active"
                  render={({ field }) => (
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <label htmlFor="is_active" className="text-body font-medium">
                          Active
                        </label>
                        <p id="is_active-description" className="text-caption text-muted-foreground">
                          {field.value ? "Visible on your website." : "Hidden from your website."}
                        </p>
                      </div>
                      <Switch id="is_active" checked={field.value} onCheckedChange={field.onChange} aria-describedby="is_active-description" />
                    </div>
                  )}
                />
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="sticky bottom-0 z-10 -mx-4 mt-6 flex items-center justify-end gap-2 border-t bg-background/95 px-4 py-3 backdrop-blur lg:-mx-6 lg:px-6">
          {isDirty ? <p className="mr-auto hidden text-meta text-muted-foreground sm:block">You have unsaved changes</p> : null}
          <Button type="button" variant="outline" onClick={() => navigate(ROUTES.services)} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="animate-spin" aria-hidden /> : null}
            {isSubmitting ? "Saving…" : "Save Service"}
          </Button>
        </div>
      </form>
      <UnsavedChangesDialog blocker={blocker} />
    </FormProvider>
  )
}
