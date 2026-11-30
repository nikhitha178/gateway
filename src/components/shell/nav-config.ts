import {
  ArrowLeftRight,
  BadgePercent,
  BarChart3,
  Building2,
  History,
  KeyRound,
  Gauge,
  LayoutDashboard,
  ListTree,
  type LucideIcon,
  Server,
  Settings,
  Sparkles,
  TrendingUp,
  Undo2,
  Wallet,
} from "lucide-react"

export interface NavItem {
  title: string
  href: string
  icon: LucideIcon
  badge?: string
  /** "gold" marks AI / marketplace destinations in the icon colour system; default is navy. */
  tone?: "navy" | "gold"
}
export interface NavGroup {
  label: string
  items: NavItem[]
  admin?: boolean
}

/** User dashboard (/dashboard and the workspace pages). */
export const userNavGroups: NavGroup[] = [
  {
    label: "Workspace",
    items: [
      { title: "Overview", href: "/dashboard", icon: LayoutDashboard },
      { title: "AI Marketplace", href: "/marketplace", icon: Sparkles, tone: "gold" },
      { title: "Usage Analytics", href: "/usage", icon: BarChart3 },
      { title: "Request Logs", href: "/logs", icon: ListTree },
      { title: "API Keys", href: "/api-keys", icon: KeyRound },
    ],
  },
  {
    label: "Billing",
    items: [
      { title: "Wallet", href: "/wallet", icon: Wallet },
    ],
  },
  {
    label: "General",
    items: [{ title: "Settings", href: "/settings", icon: Settings }],
  },
]

/** Admin dashboard (/admin) — administration pages only. */
export const adminNavGroups: NavGroup[] = [
  {
    label: "Admin",
    admin: true,
    items: [{ title: "Admin Overview", href: "/admin", icon: Gauge }],
  },
  {
    label: "Finance",
    admin: true,
    items: [
      { title: "Pricing & Markup", href: "/admin/pricing", icon: BadgePercent },
      { title: "Margins & Reports", href: "/admin/reports", icon: TrendingUp },
      { title: "Refunds & Credits", href: "/admin/refunds", icon: Undo2, badge: "3" },
      { title: "Reconciliation", href: "/admin/reconciliation", icon: ArrowLeftRight },
    ],
  },
  {
    label: "Platform",
    admin: true,
    items: [
      { title: "Providers", href: "/admin/providers", icon: Server },
      { title: "Organizations", href: "/admin/organizations", icon: Building2 },
      { title: "Audit Logs", href: "/admin/audit-logs", icon: History },
    ],
  },
]

/** Admin pages live under /admin; everything else belongs to the user dashboard. */
export const isAdminPath = (pathname: string) => pathname === "/admin" || pathname.startsWith("/admin/")
export const navGroupsFor = (pathname: string) => (isAdminPath(pathname) ? adminNavGroups : userNavGroups)
export const navGroups = [...userNavGroups, ...adminNavGroups]

/** Human labels for URL segments used in the header title / breadcrumb trail. */
export const segmentLabels: Record<string, string> = {
  dashboard: "Overview",
  marketplace: "AI Marketplace",
  usage: "Usage Analytics",
  logs: "Request Logs",
  "api-keys": "API Keys",
  wallet: "Wallet",
  admin: "Admin",
  pricing: "Pricing & Markup",
  reports: "Margins & Reports",
  refunds: "Refunds & Credits",
  reconciliation: "Reconciliation",
  providers: "Providers",
  organizations: "Organizations",
  "audit-logs": "Audit Logs",
  settings: "Settings",
}

/** Every navigable app route (used by tests and the command palette). */
export const allNavItems = navGroups.flatMap((g) => g.items.map((i) => ({ ...i, group: g.label, admin: !!g.admin })))
