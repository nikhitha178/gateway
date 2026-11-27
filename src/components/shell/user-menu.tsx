"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import { CreditCard, Laptop, LogOut, Moon, Settings, Shield, Sun, User } from "lucide-react"
import { toast } from "sonner"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useMounted } from "@/components/shared/theme-toggle"
import { useAppState } from "@/providers/app-state"
import { currentUser } from "@/lib/mock-data"
import { initials } from "@/lib/format"

export function UserMenu() {
  const router = useRouter()
  const { theme, setTheme } = useTheme()
  const mounted = useMounted()
  const { isAdmin, setIsAdmin } = useAppState()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="rounded-full" aria-label="Open user menu">
        <Avatar className="size-8">
          <AvatarFallback className="bg-navy text-xs font-semibold text-primary-foreground dark:text-black">{initials(currentUser.name)}</AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="font-normal">
          <div className="text-sm font-medium">{currentUser.name}</div>
          <div className="text-xs text-muted-foreground">{currentUser.email}</div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem asChild>
            <Link href="/settings"><User /> Profile</Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/wallet"><CreditCard /> Billing</Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/settings"><Settings /> Settings</Link>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <Sun className="size-4 dark:hidden" />
            <Moon className="hidden size-4 dark:block" /> Theme
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuRadioGroup value={mounted ? theme : undefined} onValueChange={setTheme}>
              <DropdownMenuRadioItem value="light"><Sun className="size-4" /> Light</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="dark"><Moon className="size-4" /> Dark</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="system"><Laptop className="size-4" /> System</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuCheckboxItem
          checked={isAdmin}
          onCheckedChange={(v) => {
            setIsAdmin(!!v)
            toast(v ? "Admin console enabled" : "Admin console hidden", { description: "Demo role toggle — no real permissions change." })
            if (!v && window.location.pathname.startsWith("/admin")) router.push("/dashboard")
          }}
        >
          <Shield className="size-4" /> Admin view
        </DropdownMenuCheckboxItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => {
            toast("Signed out", { description: "This is a demo — no session existed." })
            router.push("/sign-in")
          }}
        >
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
