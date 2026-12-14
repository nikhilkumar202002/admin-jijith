import { Mail, ShieldCheck, User } from "lucide-react"
import { useEffect } from "react"
import { useLocation } from "react-router-dom"

import { PageHeader } from "@/components/shared/page-header"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChangePasswordCard } from "@/features/account/components/change-password-card"
import { useAuth } from "@/features/auth/auth-context"
import { initials } from "@/utils/formatters"

export function AccountPage() {
  const { user } = useAuth()
  const { hash } = useLocation()

  useEffect(() => {
    if (!hash) return
    const target = document.getElementById(hash.slice(1))
    target?.scrollIntoView({ behavior: "smooth", block: "start" })
    target?.querySelector<HTMLInputElement>("input")?.focus({ preventScroll: true })
  }, [hash])

  return (
    <>
      <PageHeader title="Account Settings" description="Your administrator profile and sign-in security." />
      <div className="max-w-4xl space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Administrator profile</CardTitle>
            <CardDescription>The account used to sign in to this CMS.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <Avatar className="size-14">
                <AvatarFallback className="bg-primary text-lg font-semibold text-primary-foreground">{initials(user?.name)}</AvatarFallback>
              </Avatar>
              <dl className="grid flex-1 grid-cols-1 gap-4 md:grid-cols-3">
                <ProfileItem icon={User} label="Name" value={user?.name ?? "—"} />
                <ProfileItem icon={Mail} label="Login email" value={user?.email ?? "—"} />
                <ProfileItem icon={ShieldCheck} label="Account type" value="Administrator" />
              </dl>
            </div>
            <p className="mt-5 border-t pt-4 text-caption text-muted-foreground">
              Profile details are managed on the server and can't be edited here. Your public contact email is set in Site Settings.
            </p>
          </CardContent>
        </Card>
        <ChangePasswordCard />
      </div>
    </>
  )
}

function ProfileItem({ icon: Icon, label, value }: { icon: typeof User; label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1.5 text-caption text-muted-foreground">
        <Icon className="size-3.5" aria-hidden />
        {label}
      </dt>
      <dd className="mt-1 truncate text-body font-medium" title={value}>
        {value}
      </dd>
    </div>
  )
}
