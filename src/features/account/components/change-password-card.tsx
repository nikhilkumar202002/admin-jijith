import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation } from "@tanstack/react-query"
import { AlertCircle, Check, Circle, Info, Loader2 } from "lucide-react"
import { useState } from "react"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"

import { authApi } from "@/api/auth.api"
import type { ChangePasswordPayload } from "@/types"
import { applyServerErrors, directFields, toApiError } from "@/utils/api-error"
import { FormField } from "@/components/shared/form-field"
import { fieldDescribedBy } from "@/lib/a11y"
import { PasswordInput } from "@/components/shared/password-input"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { CHANGE_PASSWORD_ANCHOR } from "@/config/routes"
import { useAuth } from "@/features/auth/auth-context"
import { changePasswordSchema, PASSWORD_REQUIREMENTS, type ChangePasswordValues } from "@/features/auth/schemas"
import { cn } from "@/lib/utils"

export function ChangePasswordCard() {
  const { endSession } = useAuth()
  const [formError, setFormError] = useState<string | null>(null)
  const changePassword = useMutation({ mutationFn: (payload: ChangePasswordPayload) => authApi.changePassword(payload) })

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { current_password: "", password: "", password_confirmation: "" },
  })
  const password = useWatch({ control, name: "password" })

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      const message = await changePassword.mutateAsync(values)
      toast.success(message || "Password changed. Please sign in again.")
      // The backend revokes every token, so this session is over.
      endSession("password-changed")
    } catch (error) {
      const apiError = toApiError(error)
      if (apiError.isCancelled || apiError.kind === "unauthorized") return
      if (apiError.isValidation) {
        const unmapped = applyServerErrors(
          apiError,
          setError,
          directFields<ChangePasswordValues>(["current_password", "password", "password_confirmation"]),
        )
        setFormError(unmapped[0] ?? null)
      } else {
        setFormError(apiError.displayMessage)
      }
    }
  })

  return (
    <Card id={CHANGE_PASSWORD_ANCHOR} className="scroll-mt-24">
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-(--card-spacing)">
        <CardHeader>
          <CardTitle>Change password</CardTitle>
          <CardDescription>Use a strong password that you don't use anywhere else.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {formError ? (
            <Alert variant="destructive">
              <AlertCircle aria-hidden />
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          ) : null}
          <FormField id="current_password" label="Current password" required error={errors.current_password?.message}>
            <PasswordInput
              id="current_password"
              autoComplete="current-password"
              aria-invalid={Boolean(errors.current_password)}
              aria-describedby={fieldDescribedBy("current_password", { error: errors.current_password })}
              {...register("current_password")}
            />
          </FormField>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <FormField id="password" label="New password" required error={errors.password?.message}>
              <PasswordInput
                id="password"
                autoComplete="new-password"
                aria-invalid={Boolean(errors.password)}
                aria-describedby={cn("password-requirements", errors.password && "password-error")}
                {...register("password")}
              />
            </FormField>
            <FormField id="password_confirmation" label="Confirm new password" required error={errors.password_confirmation?.message}>
              <PasswordInput
                id="password_confirmation"
                autoComplete="new-password"
                aria-invalid={Boolean(errors.password_confirmation)}
                aria-describedby={fieldDescribedBy("password_confirmation", { error: errors.password_confirmation })}
                {...register("password_confirmation")}
              />
            </FormField>
          </div>
          <div id="password-requirements" className="rounded-lg border bg-muted/40 p-4">
            <p className="mb-2 text-meta font-medium">Your new password must have:</p>
            <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {PASSWORD_REQUIREMENTS.map((rule) => {
                const met = rule.test(password)
                return (
                  <li key={rule.id} className={cn("flex items-center gap-2 text-meta", met ? "text-success-text" : "text-muted-foreground")}>
                    {met ? <Check className="size-4" aria-hidden /> : <Circle className="size-4" aria-hidden />}
                    {rule.label}
                    <span className="sr-only">{met ? "(met)" : "(not met)"}</span>
                  </li>
                )
              })}
            </ul>
          </div>
          <p className="flex items-start gap-2 text-meta text-muted-foreground">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            Changing your password signs you out everywhere, including this browser. You'll need to sign in again with your new password.
          </p>
        </CardContent>
        <CardFooter className="justify-end">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="animate-spin" aria-hidden /> : null}
            {isSubmitting ? "Changing password…" : "Change Password"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}
