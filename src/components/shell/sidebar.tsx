"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { LifeBuoy, PanelLeftClose, PanelLeftOpen, Wallet, X } from "lucide-react"
import { Logo, LogoMark } from "@/components/brand/logo"
import { OrgSwitcher } from "@/components/shell/org-switcher"
import { allNavItems, homeItem, navGroups, type NavItem } from "@/components/shell/nav-config"
import { ICON_STROKE } from "@/components/shared/icon-tile"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useAppState } from "@/providers/app-state"
import { usd } from "@/lib/format"
import { cn } from "@/lib/utils"

/* ------------------------------------------------------------------ */
/* Collapse state                                                      */
/* ------------------------------------------------------------------ */

export const SIDEBAR_STORAGE_KEY = "peafox-sidebar"

/**
 * The collapsed flag lives on <html data-sidebar="collapsed">. An inline script in the
 * root layout sets it before first paint from localStorage, so there is no width flash.
 * CSS reads it through the `collapsed:` variant; this hook mirrors it for JS (tooltips, aria).
 */
export function useSidebarCollapsed() {
  const [collapsed, setCollapsedState] = React.useState(false)

  React.useEffect(() => {
    setCollapsedState(document.documentElement.dataset.sidebar === "collapsed")
  }, [])

  const setCollapsed = React.useCallback((next: boolean) => {
    setCollapsedState(next)
    if (next) document.documentElement.dataset.sidebar = "collapsed"
    else delete document.documentElement.dataset.sidebar
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "collapsed" : "expanded")
    } catch {
      // storage unavailable (private mode) — preference just won't persist
    }
  }, [])

  return { collapsed, setCollapsed }
}

/* ------------------------------------------------------------------ */
/* Nav link                                                            */
/* ------------------------------------------------------------------ */

function NavLink({ item, active, showTooltip, onNavigate }: { item: NavItem; active: boolean; showTooltip: boolean; onNavigate?: () => void }) {
  const gold = item.tone === "gold"
  const link = (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      aria-label={showTooltip ? item.title : undefined}
      className={cn(
        "group/nav relative flex h-9 items-center gap-3 rounded-[10px] px-2.5 text-sm font-medium text-muted-foreground outline-none transition-colors",
        "hover:bg-sidebar-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
        "collapsed:mx-auto collapsed:w-10 collapsed:justify-center collapsed:px-0",
        active && "bg-elevated text-foreground shadow-soft ring-1 ring-border dark:bg-surface",
      )}
    >
      {/* active indicator: gold bar on the left edge (expanded) / gold dot (collapsed) */}
      <span
        aria-hidden
        className={cn(
          "absolute top-1/2 -left-3 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-gold transition-opacity collapsed:-left-[13px]",
          active ? "opacity-100" : "opacity-0",
        )}
      />
      <span
        className={cn(
          "grid size-6 shrink-0 place-items-center rounded-md transition-colors",
          active ? (gold ? "bg-icon-gold-bg text-icon-gold ring-1 ring-gold/30" : "icon-duo bg-icon-navy-bg text-icon-navy ring-1 ring-gold/30") : gold ? "text-icon-gold" : "text-icon-navy/75 group-hover/nav:text-icon-navy",
        )}
      >
        <item.icon className="size-[17px]" strokeWidth={ICON_STROKE} aria-hidden />
      </span>
      <span className="flex-1 truncate collapsed:sr-only">{item.title}</span>
      {item.badge && (
        <span className="rounded-full bg-gold px-1.5 text-[11px] leading-5 font-semibold text-[#1d1d1f] collapsed:absolute collapsed:-top-1 collapsed:-right-1 collapsed:size-4 collapsed:p-0 collapsed:text-center collapsed:text-[10px] collapsed:leading-4">
          {item.badge}
        </span>
      )}
    </Link>
  )
  if (!showTooltip) return link
  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right" sideOffset={10}>
        {item.title}
      </TooltipContent>
    </Tooltip>
  )
}

export function SidebarNav({ onNavigate, collapsed = false }: { onNavigate?: () => void; collapsed?: boolean }) {
  const pathname = usePathname()
  const { isAdmin } = useAppState()
  // Only the most specific matching item is active (e.g. /marketplace/[id] keeps AI Marketplace active).
  const matches = allNavItems.map((i) => i.href).filter((h) => pathname === h || pathname.startsWith(h + "/"))
  const activeHref = matches.sort((a, b) => b.length - a.length)[0]
  const isActive = (href: string) => (href === "/" ? pathname === "/" : href === activeHref)
  return (
    <nav aria-label="Main" className="space-y-4">
      <div className="space-y-0.5" role="group" aria-label="Home">
        <p className="px-2.5 pb-1.5 text-[11px] font-semibold tracking-wider text-muted-foreground/80 uppercase collapsed:sr-only">Home</p>
        <NavLink item={homeItem} active={isActive("/")} showTooltip={collapsed} onNavigate={onNavigate} />
      </div>
      {navGroups
        .filter((g) => !g.admin || isAdmin)
        .map((group) => (
          <div key={group.label} className="space-y-0.5" role="group" aria-label={group.label}>
            <p className="px-2.5 pb-1.5 text-[11px] font-semibold tracking-wider text-muted-foreground/80 uppercase collapsed:sr-only">{group.label}</p>
            <div aria-hidden className="mx-auto mb-2 hidden h-px w-6 bg-border collapsed:block" />
            {group.items.map((item) => (
              <NavLink key={item.href} item={item} active={isActive(item.href)} showTooltip={collapsed} onNavigate={onNavigate} />
            ))}
          </div>
        ))}
    </nav>
  )
}

/* ------------------------------------------------------------------ */
/* Sidebar content (shared by desktop rail and mobile drawer)          */
/* ------------------------------------------------------------------ */

export function SidebarContent({ onNavigate, onClose, collapsed = false, onToggle }: { onNavigate?: () => void; onClose?: () => void; collapsed?: boolean; onToggle?: () => void }) {
  const { balance } = useAppState()
  const walletLink = (
    <Link
      href="/wallet"
      onClick={onNavigate}
      aria-label={collapsed ? `Wallet balance ${usd(balance)}` : undefined}
      className="group/wallet block rounded-2xl border bg-background p-3 transition-colors hover:bg-surface collapsed:mx-auto collapsed:grid collapsed:size-10 collapsed:place-items-center collapsed:p-0"
    >
      <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <span className="grid size-6 place-items-center rounded-md bg-icon-navy-bg text-icon-navy collapsed:bg-transparent">
          <Wallet className="size-3.5" strokeWidth={ICON_STROKE} aria-hidden />
        </span>
        <span className="collapsed:sr-only">Wallet balance</span>
      </div>
      <div className={cn("mt-1.5 text-lg font-semibold tracking-tight tabular collapsed:hidden", balance < 0 && "text-danger")}>{usd(balance)}</div>
    </Link>
  )

  return (
    <div className="flex h-full flex-col gap-5 px-3 py-4">
      <div className="flex h-9 items-center justify-between gap-2 pl-1.5 collapsed:justify-center collapsed:pl-0">
        <Logo href="/" className="collapsed:hidden" />
        <Link href="/" aria-label="Peafox home" className="hidden rounded-lg collapsed:block">
          <LogoMark />
        </Link>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Close navigation" className="grid size-9 place-items-center rounded-lg text-muted-foreground hover:bg-sidebar-accent hover:text-foreground">
            <X className="size-[18px]" />
          </button>
        )}
      </div>

      <div className="collapsed:hidden">
        <OrgSwitcher />
      </div>

      <div className="-mx-3 flex-1 overflow-x-hidden overflow-y-auto px-3 pt-1">
        <SidebarNav onNavigate={onNavigate} collapsed={collapsed} />
      </div>

      <div className="space-y-1.5">
        {collapsed ? (
          <Tooltip>
            <TooltipTrigger asChild>{walletLink}</TooltipTrigger>
            <TooltipContent side="right" sideOffset={10}>Wallet · {usd(balance)}</TooltipContent>
          </Tooltip>
        ) : (
          walletLink
        )}
        <Link
          href="/onboarding"
          onClick={onNavigate}
          className="flex h-9 items-center gap-3 rounded-[10px] px-2.5 text-sm text-muted-foreground hover:bg-sidebar-accent hover:text-foreground collapsed:hidden"
        >
          <LifeBuoy className="size-4 text-icon-navy/75" strokeWidth={ICON_STROKE} /> Getting started
        </Link>
        {onToggle && (
          <SidebarToggle collapsed={collapsed} onToggle={onToggle} />
        )}
      </div>
    </div>
  )
}

function SidebarToggle({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const Icon = collapsed ? PanelLeftOpen : PanelLeftClose
  const btn = (
    <button
      type="button"
      onClick={onToggle}
      aria-controls="desktop-sidebar"
      aria-expanded={!collapsed}
      aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      className="flex h-9 w-full items-center gap-3 rounded-[10px] px-2.5 text-sm text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground collapsed:mx-auto collapsed:w-10 collapsed:justify-center collapsed:px-0"
    >
      <Icon className="size-4 text-icon-navy" strokeWidth={ICON_STROKE} aria-hidden />
      <span className="flex-1 text-left collapsed:sr-only">Collapse</span>
      <kbd className="rounded border bg-background px-1 font-mono text-[10px] collapsed:hidden">Ctrl B</kbd>
    </button>
  )
  return collapsed ? (
    <Tooltip>
      <TooltipTrigger asChild>{btn}</TooltipTrigger>
      <TooltipContent side="right" sideOffset={10}>Expand sidebar · Ctrl B</TooltipContent>
    </Tooltip>
  ) : (
    btn
  )
}

/** Desktop rail (lg+). Width animates between 16rem and 4.75rem; the main column flexes to fill. */
export function Sidebar() {
  const { collapsed, setCollapsed } = useSidebarCollapsed()

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        e.preventDefault()
        setCollapsed(document.documentElement.dataset.sidebar !== "collapsed")
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [setCollapsed])

  return (
    <aside
      id="desktop-sidebar"
      data-desktop-sidebar
      aria-label="Sidebar"
      className="sticky top-0 hidden h-dvh w-64 shrink-0 border-r bg-sidebar transition-[width] duration-200 ease-out motion-reduce:transition-none lg:block collapsed:w-[76px]"
    >
      <SidebarContent collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
    </aside>
  )
}
