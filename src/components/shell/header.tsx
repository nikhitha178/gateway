"use client"

import * as React from "react"
import { usePathname, useRouter } from "next/navigation"
import { Bell, FlaskConical, House, LayoutDashboard, Menu, Search, ShieldCheck } from "lucide-react"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Breadcrumbs } from "@/components/shell/breadcrumbs"
import { SidebarContent } from "@/components/shell/sidebar"
import { UserMenu } from "@/components/shell/user-menu"
import { ThemeToggle } from "@/components/shared/theme-toggle"
import { isAdminPath, navGroupsFor } from "@/components/shell/nav-config"
import { models } from "@/lib/mock-data"

const notifications = [
  { title: "DeepSeek models unavailable", body: "Simulated provider outage — marked unavailable in the marketplace.", time: "6h ago", tone: "bg-danger" },
  { title: "production-api at 88% of its budget", body: "Monthly key budget resets on Dec 1.", time: "Today", tone: "bg-warning" },
  { title: "Wallet top-up pending", body: "$250.00 bank transfer is awaiting confirmation.", time: "1h ago", tone: "bg-info" },
]

export function Header() {
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const [cmdOpen, setCmdOpen] = React.useState(false)
  const router = useRouter()
  const pathname = usePathname()
  const admin = isAdminPath(pathname)

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setCmdOpen((o) => !o)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const go = (href: string) => {
    setCmdOpen(false)
    router.push(href)
  }

  return (
    <header className="glass sticky top-0 z-30 flex h-16 items-center gap-3 border-b px-4 sm:px-6 lg:px-8">
      <Button variant="ghost" size="icon" className="-ml-2 lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation" aria-expanded={mobileOpen}>
        <Menu className="text-icon-navy" />
      </Button>
      <div className="min-w-0 flex-1">
        <Breadcrumbs />
      </div>

      <Tooltip>
        <TooltipTrigger asChild>
          <span tabIndex={0} className="hidden shrink-0 items-center gap-1.5 rounded-full bg-icon-gold-bg px-2.5 py-1 text-[11px] font-semibold text-icon-gold ring-1 ring-gold/25 sm:inline-flex">
            <FlaskConical className="size-3.5" strokeWidth={1.75} aria-hidden /> Demo data
          </span>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="max-w-64 text-center">
          Every figure here — traffic, provider health, spend and security events — is simulated. No real providers, payments or keys are connected.
        </TooltipContent>
      </Tooltip>

      <button
        type="button"
        onClick={() => setCmdOpen(true)}
        className="hidden h-9 w-60 items-center gap-2 rounded-lg bg-surface px-3 text-sm text-muted-foreground transition-colors hover:text-foreground md:flex"
      >
        <Search className="size-4" />
        <span className="flex-1 text-left">Search Peafox…</span>
        <kbd className="rounded-md border bg-background px-1.5 font-mono text-[10px]">Ctrl K</kbd>
      </button>
      <Button variant="ghost" size="icon" className="rounded-full md:hidden" onClick={() => setCmdOpen(true)} aria-label="Search">
        <Search className="size-[18px]" />
      </Button>

      <Popover>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="icon" className="relative rounded-full" aria-label="Notifications, 3 unread">
            <Bell className="size-[18px]" />
            <span className="absolute top-2 right-2 size-2 rounded-full bg-gold ring-2 ring-background" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-80 p-0">
          <div className="border-b px-4 py-3 text-sm font-semibold">Notifications</div>
          <ul className="divide-y">
            {notifications.map((n) => (
              <li key={n.title} className="flex gap-3 px-4 py-3">
                <span className={`mt-1.5 size-2 shrink-0 rounded-full ${n.tone}`} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{n.title}</p>
                  <p className="text-xs text-muted-foreground">{n.body}</p>
                </div>
                <span className="text-[11px] whitespace-nowrap text-muted-foreground">{n.time}</span>
              </li>
            ))}
          </ul>
        </PopoverContent>
      </Popover>
      <ThemeToggle />
      <UserMenu />

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" showCloseButton={false} className="w-[min(18rem,85vw)] bg-sidebar p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SheetDescription className="sr-only">Peafox main navigation</SheetDescription>
          <SidebarContent onNavigate={() => setMobileOpen(false)} onClose={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <CommandDialog open={cmdOpen} onOpenChange={setCmdOpen} title="Search Peafox" description="Jump to a page or model">
        <CommandInput placeholder="Search pages and models…" />
        <CommandList>
          <CommandEmpty>No results.</CommandEmpty>
          <CommandGroup heading="Site">
            <CommandItem value="Home public site" onSelect={() => go("/")}>
              <House className="size-4" /> Home
            </CommandItem>
            {admin ? (
              <CommandItem value="Switch to user dashboard" onSelect={() => go("/dashboard")}>
                <LayoutDashboard className="size-4" /> User dashboard
              </CommandItem>
            ) : (
              <CommandItem value="Switch to admin dashboard admin view" onSelect={() => go("/admin")}>
                <ShieldCheck className="size-4" /> Admin dashboard
              </CommandItem>
            )}
          </CommandGroup>
          {navGroupsFor(pathname).map((g) => (
              <CommandGroup key={g.label} heading={g.label}>
                {g.items.map((i) => (
                  <CommandItem key={i.href} value={`${g.label} ${i.title}`} onSelect={() => go(i.href)}>
                    <i.icon className="size-4" /> {i.title}
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          {!admin && (
          <CommandGroup heading="Models">
            {models.slice(0, 12).map((m) => (
              <CommandItem key={m.id} value={`model ${m.name}`} onSelect={() => go(`/marketplace/${m.id}`)}>
                {m.name}
              </CommandItem>
            ))}
          </CommandGroup>
          )}
        </CommandList>
      </CommandDialog>
    </header>
  )
}
