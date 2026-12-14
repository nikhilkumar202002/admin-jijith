import { zodResolver } from "@hookform/resolvers/zod"
import { AlertCircle, CheckCircle2, Clock, Loader2 } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { useLocation, useNavigate } from "react-router-dom"

import { applyServerErrors, directFields, toApiError } from "@/utils/api-error"
import { Wordmark } from "@/components/layout/wordmark"
import { FormField } from "@/components/shared/form-field"
import { fieldDescribedBy } from "@/lib/a11y"
import { PasswordInput } from "@/components/shared/password-input"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { env } from "@/config/env"
import { ROUTES } from "@/config/routes"
import { useAuth } from "@/features/auth/auth-context"
import { loginSchema, type LoginValues } from "@/features/auth/schemas"

export function LoginPage() {
  const { login, signOutReason } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [formError, setFormError] = useState<string | null>(null)
  const from = (location.state as { from?: string } | null)?.from

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  })

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      await login(values)
      const safeFrom = from && from.startsWith("/") && !from.startsWith("//") && !from.startsWith(ROUTES.login) ? from : ROUTES.dashboard
      navigate(safeFrom, { replace: true })
    } catch (error) {
      // 401 here means wrong credentials, not an expired session.
      const apiError = toApiError(error)
      if (apiError.isValidation) {
        const unmapped = applyServerErrors(apiError, setError, directFields<LoginValues>(["email", "password"]))
        setFormError(unmapped[0] ?? null)
      } else {
        setFormError(apiError.displayMessage)
      }
    }
  })

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-[400px]">
        <div className="mb-8 flex justify-center">
          <Wordmark />
        </div>

        <div className="rounded-2xl border bg-card p-6 shadow-card sm:p-8">
          <div className="mb-6 space-y-1.5 text-center">
            <h1 className="text-section-title font-semibold">Welcome back</h1>
            <p className="text-body text-muted-foreground">Sign in to manage your portfolio</p>
          </div>

          {signOutReason === "expired" && !formError ? (
            <Alert className="mb-5">
              <Clock aria-hidden />
              <AlertTitle>Your session has expired</AlertTitle>
              <AlertDescription>Please sign in again to continue.</AlertDescription>
            </Alert>
          ) : null}
          {signOutReason === "password-changed" && !formError ? (
            <Alert className="mb-5 border-success/25 bg-success-muted text-success-text">
              <CheckCircle2 aria-hidden />
              <AlertTitle>Password changed</AlertTitle>
              <AlertDescription className="text-success-text/90">Sign in with your new password.</AlertDescription>
            </Alert>
          ) : null}
          {formError ? (
            <Alert variant="destructive" className="mb-5" aria-live="assertive">
              <AlertCircle aria-hidden />
              <AlertTitle>Unable to sign in</AlertTitle>
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          ) : null}

          <form onSubmit={onSubmit} noValidate className="space-y-5">
            <FormField id="email" label="Email address" error={errors.email?.message}>
              <Input
                id="email"
                type="email"
                autoComplete="username"
                inputMode="email"
                placeholder="you@example.com"
                autoFocus
                className="h-10"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={fieldDescribedBy("email", { error: errors.email })}
                {...register("email")}
              />
            </FormField>
            <FormField id="password" label="Password" error={errors.password?.message}>
              <PasswordInput
                id="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                className="h-10"
                aria-invalid={Boolean(errors.password)}
                aria-describedby={fieldDescribedBy("password", { error: errors.password })}
                {...register("password")}
              />
            </FormField>
            <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="animate-spin" aria-hidden /> : null}
              {isSubmitting ? "Signing in…" : "Sign In"}
            </Button>
          </form>
        </div>

        <p className="mt-6 text-center text-caption text-muted-foreground">
          {env.appName} ·{" "}
          <a href={env.websiteUrl} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:text-foreground hover:underline">
            jijithrnair.com
          </a>
        </p>
      </div>
    </div>
  )
}
