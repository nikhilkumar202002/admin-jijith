import { KeyRound, LogOut, UserCog } from "lucide-react"
import { useNavigate } from "react-router-dom"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { CHANGE_PASSWORD_ANCHOR, ROUTES } from "@/config/routes"
import { useAuth } from "@/features/auth/auth-context"
import { initials } from "@/utils/formatters"

export function UserMenu() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-2 rounded-full p-0.5 outline-none hover:ring-4 hover:ring-muted focus-visible:ring-3 focus-visible:ring-ring/40"
          aria-label="Open account menu"
        >
          <Avatar className="size-8">
            <AvatarFallback className="bg-primary text-[12px] font-semibold text-primary-foreground">{initials(user?.name)}</AvatarFallback>
          </Avatar>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="font-normal">
          <p className="truncate text-body font-medium text-foreground">{user?.name ?? "Administrator"}</p>
          <p className="truncate text-caption text-muted-foreground">{user?.email}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => navigate(ROUTES.account)}>
          <UserCog aria-hidden />
          Account Settings
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate(`${ROUTES.account}#${CHANGE_PASSWORD_ANCHOR}`)}>
          <KeyRound aria-hidden />
          Change Password
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={() => void logout()}>
          <LogOut aria-hidden />
          Logout
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
