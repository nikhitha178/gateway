import {
  ArrowLeftRight,
  BadgePercent,
  BarChart3,
  Building2,
  House,
  KeyRound,
  LayoutDashboard,
  ListTree,
  type LucideIcon,
  ReceiptText,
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
  /** Shown in breadcrumbs and the header title (defaults to `title`). */
  pageTitle?: string
}
export interface NavGroup {
  label: string
  items: NavItem[]
  admin?: boolean
}

/** Public site entry — rendered above the app groups so users can always get back. */
export const homeItem: NavItem = { title: "Home", href: "/", icon: House }

export const navGroups: NavGroup[] = [
  {
    label: "Workspace",
    items: [
      { title: "Overview", href: "/dashboard", icon: LayoutDashboard },
      { title: "Marketplace", href: "/marketplace", icon: Sparkles, tone: "gold", pageTitle: "AI Marketplace" },
      { title: "Usage", href: "/usage", icon: BarChart3, pageTitle: "Usage analytics" },
      { title: "Request logs", href: "/logs", icon: ListTree },
      { title: "API keys", href: "/api-keys", icon: KeyRound },
    ],
  },
  {
    label: "Billing",
    items: [
      { title: "Wallet", href: "/wallet", icon: Wallet, pageTitle: "Wallet & top-up" },
      { title: "Invoices", href: "/invoices", icon: ReceiptText },
      { title: "Settings", href: "/settings", icon: Settings, pageTitle: "Organization settings" },
    ],
  },
  {
    label: "Admin",
    admin: true,
    items: [
      { title: "Pricing & markup", href: "/admin/pricing", icon: BadgePercent },
      { title: "Margins & reports", href: "/admin/reports", icon: TrendingUp },
      { title: "Refunds & credits", href: "/admin/refunds", icon: Undo2, badge: "3" },
      { title: "Reconciliation", href: "/admin/reconciliation", icon: ArrowLeftRight },
      { title: "Providers", href: "/admin/providers", icon: Server },
      { title: "Organizations", href: "/admin/organizations", icon: Building2, pageTitle: "Organizations & audit log" },
    ],
  },
]

const allItems = navGroups.flatMap((g) => g.items.map((i) => ({ ...i, group: g.label })))

/** The nav item that owns a pathname (longest matching prefix). */
export function findNavItem(pathname: string) {
  return allItems
    .filter((i) => pathname === i.href || pathname.startsWith(i.href + "/"))
    .sort((a, b) => b.href.length - a.href.length)[0]
}

/** Human labels for URL segments used in breadcrumbs. */
export const segmentLabels: Record<string, string> = {
  dashboard: "Overview",
  marketplace: "AI Marketplace",
  usage: "Usage analytics",
  logs: "Request logs",
  "api-keys": "API keys",
  wallet: "Wallet & top-up",
  invoices: "Invoices",
  settings: "Organization settings",
  admin: "Admin",
  pricing: "Pricing & markup",
  reports: "Margins & reports",
  refunds: "Refunds & credits",
  reconciliation: "Reconciliation",
  providers: "Providers",
  organizations: "Organizations & audit log",
}
