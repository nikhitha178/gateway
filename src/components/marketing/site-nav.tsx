"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowRight, LayoutDashboard, Menu } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { ThemeToggle } from "@/components/shared/theme-toggle"
import { cn } from "@/lib/utils"

const links = [
  { label: "Home", href: "/", current: true },
  { label: "Explore Models", href: "/marketplace" },
  { label: "Gateway", href: "#gateway" },
  { label: "Providers", href: "#providers" },
  { label: "Pricing", href: "#pricing" },
  { label: "Dashboard", href: "/dashboard" },
]

function NavLink({ href, label, current, className, onClick }: { href: string; label: string; current?: boolean; className?: string; onClick?: () => void }) {
  const cls = cn(
    "rounded-full px-3.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface hover:text-foreground",
    current && "bg-surface text-foreground",
    className,
  )
  // In-page anchors use a plain <a> so the browser handles smooth scroll and history.
  if (href.startsWith("#"))
    return (
      <a href={href} onClick={onClick} className={cls}>
        {label}
      </a>
    )
  return (
    <Link href={href} onClick={onClick} aria-current={current ? "page" : undefined} className={cls}>
      {label}
    </Link>
  )
}

export function SiteNav() {
  const [open, setOpen] = React.useState(false)
  const [scrolled, setScrolled] = React.useState(false)

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  return (
    <header className={cn("sticky top-0 z-40 transition-[border-color,background-color] duration-300", scrolled ? "glass border-b" : "border-b border-transparent")}>
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <Logo href="/" />
        <nav aria-label="Primary" className="hidden flex-1 items-center justify-center gap-0.5 lg:flex">
          {links.map((l) => (
            <NavLink key={l.label} {...l} />
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1 lg:ml-0">
          <ThemeToggle />
          <Button asChild variant="ghost" className="hidden rounded-full sm:inline-flex">
            <Link href="/sign-in">Sign in</Link>
          </Button>
          <Button asChild className="hidden rounded-full px-5 sm:inline-flex">
            <Link href="/sign-up">
              Get started <ArrowRight />
            </Link>
          </Button>
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open}>
            <Menu />
          </Button>
        </div>
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-[min(20rem,88vw)] p-6">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SheetDescription className="sr-only">Site navigation</SheetDescription>
          <Logo href="/" className="mt-1" />
          <nav aria-label="Mobile" className="mt-8 flex flex-col gap-1">
            {links.map((l) => (
              <NavLink key={l.label} {...l} onClick={() => setOpen(false)} className="rounded-xl px-3 py-2.5 text-[15px]" />
            ))}
          </nav>
          <div className="mt-6 flex flex-col gap-2 border-t pt-6">
            <Button asChild variant="outline" className="rounded-full">
              <Link href="/sign-in" onClick={() => setOpen(false)}>
                Sign in
              </Link>
            </Button>
            <Button asChild className="rounded-full">
              <Link href="/sign-up" onClick={() => setOpen(false)}>
                Get started
              </Link>
            </Button>
            <Button asChild variant="ghost" className="rounded-full text-muted-foreground">
              <Link href="/dashboard" onClick={() => setOpen(false)}>
                <LayoutDashboard /> Open the demo dashboard
              </Link>
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </header>
  )
}
