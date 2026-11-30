"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ChevronRight, House } from "lucide-react"
import { segmentLabels } from "@/components/shell/nav-config"
import { modelById, orgs } from "@/lib/mock-data"
import { teams } from "@/lib/gateway-data"

export function useCrumbs() {
  const pathname = usePathname()
  const segments = pathname.split("/").filter(Boolean)
  return segments.map((seg, i) => {
    const href = "/" + segments.slice(0, i + 1).join("/")
    // A model page shows the model's name in its own identity card, so the toolbar says
    // "Model details" rather than repeating the name.
    const label =
      segmentLabels[seg] ??
      (modelById(seg) ? "Model details" : orgs.find((o) => o.id === seg)?.name ?? teams.find((t) => t.id === seg)?.name ?? decodeURIComponent(seg))
    return { href, label: seg === "admin" && i === segments.length - 1 ? "Admin Overview" : label }
  })
}

/**
 * Header title + trail. The current page's name is shown here once (as the page's visual
 * title), so pages don't repeat a large heading underneath. "Home" always returns to the
 * public site; "Dashboard" returns to the overview.
 */
export function Breadcrumbs() {
  const crumbs = useCrumbs()
  const current = crumbs[crumbs.length - 1]
  const trail = crumbs.slice(0, -1)
  // admin pages trail through "Admin" (/admin); user pages through "Dashboard" (/dashboard)
  const onOverview = current?.href === "/dashboard" || current?.href.startsWith("/admin") === true
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex min-w-0 items-center gap-1.5 text-sm">
        <li className="flex items-center">
          <Link href="/" className="flex items-center gap-1.5 rounded-md text-muted-foreground transition-colors hover:text-foreground" aria-label="Home (public site)">
            <House className="size-4" strokeWidth={1.75} aria-hidden />
            <span className="hidden xl:inline">Home</span>
          </Link>
        </li>
        {!onOverview && (
          <li className="hidden items-center gap-1.5 md:flex">
            <ChevronRight className="size-3.5 text-muted-foreground/60" aria-hidden />
            <Link href="/dashboard" className="text-muted-foreground transition-colors hover:text-foreground">
              Dashboard
            </Link>
          </li>
        )}
        {trail.map((c) => (
          <li key={c.href} className="hidden items-center gap-1.5 md:flex">
            <ChevronRight className="size-3.5 text-muted-foreground/60" aria-hidden />
            <Link href={c.href} className="truncate text-muted-foreground transition-colors hover:text-foreground">
              {c.label}
            </Link>
          </li>
        ))}
        {current && (
          <li className="flex min-w-0 items-center gap-1.5">
            <ChevronRight className="size-3.5 shrink-0 text-muted-foreground/60" aria-hidden />
            <span aria-current="page" className="truncate text-[15px] font-semibold tracking-tight text-foreground">
              {current.label}
            </span>
          </li>
        )}
      </ol>
    </nav>
  )
}
