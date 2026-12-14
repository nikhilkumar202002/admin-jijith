import { zodResolver } from "@hookform/resolvers/zod"
import { AlertCircle, CheckCircle2, Clock, FlaskConical, Loader2 } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { useLocation, useNavigate } from "react-router-dom"

import { toApiError } from "@/utils/api-error"
import { Wordmark } from "@/components/layout/wordmark"
import { FormField } from "@/components/shared/form-field"
import { fieldDescribedBy } from "@/lib/a11y"
import { PasswordInput } from "@/components/shared/password-input"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { env, IS_MOCK_API } from "@/config/env"
import { ROUTES } from "@/config/routes"
import { useAuth } from "@/features/auth/auth-context"
import { loginSchema, type LoginValues } from "@/features/auth/schemas"
import { MOCK_CREDENTIALS } from "@/mocks"

export function LoginPage() {
  const { login, signOutReason } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [formError, setFormError] = useState<string | null>(null)
  const from = (location.state as { from?: string } | null)?.from

  const {
    register,
    handleSubmit,
    setValue,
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
      navigate(from && from !== ROUTES.login ? from : ROUTES.dashboard, { replace: true })
    } catch (error) {
      const apiError = toApiError(error)
      if (apiError.isValidation) {
        for (const field of ["email", "password"] as const) {
          const message = apiError.firstFieldError(field)
          if (message) setError(field, { message })
        }
      }
      setFormError(apiError.message)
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

        {IS_MOCK_API ? (
          <div className="mt-4 rounded-xl border border-dashed border-warning/40 bg-warning-muted p-4 text-meta text-warning-text">
            <p className="flex items-center gap-2 font-semibold">
              <FlaskConical className="size-4" aria-hidden />
              Development mock authentication
            </p>
            <p className="mt-1">
              Not connected to the Laravel API. Use <code className="font-mono">{MOCK_CREDENTIALS.email}</code> /{" "}
              <code className="font-mono">{MOCK_CREDENTIALS.password}</code>. This notice and mock sign-in are excluded from production
              builds.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-3 bg-card"
              onClick={() => {
                setValue("email", MOCK_CREDENTIALS.email, { shouldValidate: true })
                setValue("password", MOCK_CREDENTIALS.password, { shouldValidate: true })
              }}
            >
              Fill mock credentials
            </Button>
          </div>
        ) : null}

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
