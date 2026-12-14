import { ArrowLeft } from "lucide-react"
import { Link, useParams } from "react-router-dom"

import { ErrorState } from "@/components/shared/error-state"
import { LoadingState } from "@/components/shared/loading-state"
import { PageHeader } from "@/components/shared/page-header"
import { Button } from "@/components/ui/button"
import { ROUTES } from "@/config/routes"
import { ServiceForm } from "@/features/services/components/service-form"
import { useService } from "@/features/services/hooks"

function BackButton() {
  return (
    <Button variant="ghost" size="sm" asChild className="-ml-2 mb-2 text-muted-foreground">
      <Link to={ROUTES.services}>
        <ArrowLeft aria-hidden />
        Back to services
      </Link>
    </Button>
  )
}

export function ServiceCreatePage() {
  return (
    <>
      <BackButton />
      <PageHeader title="Add Service" description="Create a new service for your website." />
      <ServiceForm />
    </>
  )
}

export function ServiceEditPage() {
  const params = useParams<{ id: string }>()
  const id = Number(params.id)
  const validId = Number.isInteger(id) && id > 0
  const { data, isPending, isError, error, refetch, isRefetching } = useService(validId ? id : null)
  const notFound = !validId || (isError && (error as { status?: number }).status === 404)

  return (
    <>
      <BackButton />
      <PageHeader title="Edit Service" description={data ? `Editing “${data.name}”` : "Update this service's details."} />
      {notFound ? (
        <ErrorState title="Service not found" description="This service may have been deleted." />
      ) : isError ? (
        <ErrorState description="We couldn't load this service." onRetry={() => void refetch()} retrying={isRefetching} />
      ) : isPending ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <LoadingState variant="form" rows={3} className="lg:col-span-2" label="Loading service…" />
          <LoadingState variant="form" rows={2} />
        </div>
      ) : (
        <ServiceForm key={data.id} service={data} />
      )}
    </>
  )
}
