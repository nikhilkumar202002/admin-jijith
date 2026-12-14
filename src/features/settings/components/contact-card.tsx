import { zodResolver } from "@hookform/resolvers/zod"
import { AlertCircle, Info, Loader2 } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"

import { toApiError } from "@/utils/api-error"
import type { SiteSettings } from "@/types"
import { FormField } from "@/components/shared/form-field"
import { fieldDescribedBy } from "@/lib/a11y"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { LIMITS } from "@/config/limits"
import { useUpdateContact } from "@/features/settings/hooks"
import { contactSchema, type ContactValues } from "@/features/settings/schemas"
import { formatRelative } from "@/utils/formatters"

export function ContactCard({ settings }: { settings: SiteSettings }) {
  const update = useUpdateContact()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: { phone: settings.phone ?? "", email: settings.email ?? "" },
  })

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      const saved = await update.mutateAsync(values)
      reset({ phone: saved.phone ?? "", email: saved.email ?? "" })
    } catch (error) {
      const apiError = toApiError(error)
      for (const field of ["phone", "email"] as const) {
        const message = apiError.firstFieldError(field)
        if (message) setError(field, { message })
      }
      setFormError(apiError.message)
    }
  })

  return (
    <Card>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-(--card-spacing)">
        <CardHeader>
          <CardTitle>Contact information</CardTitle>
          <CardDescription>How visitors can reach you from your website.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <p className="flex items-start gap-2 rounded-lg border border-info/20 bg-info-muted px-3 py-2.5 text-meta text-info-text">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            These details are shown on your public website. They don't change the email or password you use to sign in to this CMS.
          </p>
          {formError ? (
            <Alert variant="destructive">
              <AlertCircle aria-hidden />
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          ) : null}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <FormField id="phone" label="Mobile number" required error={errors.phone?.message} description="Include the country code, e.g. +91 98765 43210.">
              <Input
                id="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                maxLength={LIMITS.settings.phoneMax}
                placeholder="+91 98765 43210"
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={fieldDescribedBy("phone", { error: errors.phone, description: true })}
                {...register("phone")}
              />
            </FormField>
            <FormField id="contact-email" label="Email address" required error={errors.email?.message} description="Shown as your public contact email.">
              <Input
                id="contact-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                maxLength={LIMITS.settings.emailMax}
                placeholder="hello@example.com"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={fieldDescribedBy("contact-email", { error: errors.email, description: true })}
                {...register("email")}
              />
            </FormField>
          </div>
        </CardContent>
        <CardFooter className="justify-between gap-3">
          <p className="text-caption text-muted-foreground">Last updated {formatRelative(settings.updated_at)}</p>
          <div className="flex gap-2">
            {isDirty ? (
              <Button type="button" variant="ghost" onClick={() => reset()} disabled={isSubmitting}>
                Discard
              </Button>
            ) : null}
            <Button type="submit" disabled={!isDirty || isSubmitting}>
              {isSubmitting ? <Loader2 className="animate-spin" aria-hidden /> : null}
              {isSubmitting ? "Saving…" : "Save Changes"}
            </Button>
          </div>
        </CardFooter>
      </form>
    </Card>
  )
}
