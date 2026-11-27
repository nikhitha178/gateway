import {
  Activity,
  ArrowLeftRight,
  BadgePercent,
  BarChart3,
  Boxes,
  Building2,
  CircleDollarSign,
  Gauge,
  History,
  House,
  KeyRound,
  KeySquare,
  LayoutDashboard,
  ListTree,
  type LucideIcon,
  ReceiptText,
  Route,
  Server,
  Settings,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Undo2,
  UserCog,
  Users,
  Wallet,
  WalletCards,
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

/** Public site entry — rendered above the app groups so users can always get back. */
export const homeItem: NavItem = { title: "Home", href: "/", icon: House }

export const navGroups: NavGroup[] = [
  {
    label: "Overview",
    items: [{ title: "Overview", href: "/dashboard", icon: LayoutDashboard }],
  },
  {
    label: "AI Gateway",
    items: [
      { title: "AI Marketplace", href: "/marketplace", icon: Sparkles, tone: "gold" },
      { title: "Models & Deployments", href: "/models", icon: Boxes, tone: "gold" },
      { title: "Providers", href: "/providers", icon: Server },
      { title: "Routing & Fallbacks", href: "/routing", icon: Route, tone: "gold" },
    ],
  },
  {
    label: "Access Management",
    items: [
      { title: "API Keys", href: "/api-keys", icon: KeyRound },
      { title: "Teams", href: "/teams", icon: Users },
      { title: "Organizations", href: "/organizations", icon: Building2 },
      { title: "Members & Permissions", href: "/members", icon: UserCog },
    ],
  },
  {
    label: "Budgets & Controls",
    items: [
      { title: "Budgets & Limits", href: "/budgets", icon: WalletCards },
      { title: "Rate Limits", href: "/rate-limits", icon: Gauge },
      { title: "Guardrails & Policies", href: "/guardrails", icon: ShieldCheck },
    ],
  },
  {
    label: "Observability",
    items: [
      { title: "Usage Analytics", href: "/usage", icon: BarChart3 },
      { title: "Request Logs", href: "/logs", icon: ListTree },
      { title: "Latency & Errors", href: "/latency", icon: Activity },
      { title: "Cost Analytics", href: "/costs", icon: CircleDollarSign },
    ],
  },
  {
    label: "Billing",
    items: [
      { title: "Wallet", href: "/wallet", icon: Wallet },
      { title: "Transactions", href: "/transactions", icon: ArrowLeftRight },
      { title: "Invoices", href: "/invoices", icon: ReceiptText },
    ],
  },
  {
    label: "Administration",
    admin: true,
    items: [
      { title: "Pricing & Markup", href: "/admin/pricing", icon: BadgePercent },
      { title: "Margins & Reports", href: "/admin/reports", icon: TrendingUp },
      { title: "Refunds & Credits", href: "/admin/refunds", icon: Undo2, badge: "3" },
      { title: "Reconciliation", href: "/admin/reconciliation", icon: ArrowLeftRight },
      { title: "Audit Logs", href: "/admin/audit-logs", icon: History },
    ],
  },
  {
    label: "Settings",
    items: [
      { title: "General Settings", href: "/settings", icon: Settings },
      { title: "BYOK Configuration", href: "/settings/byok", icon: KeySquare },
    ],
  },
]

/** Human labels for URL segments used in the header title / breadcrumb trail. */
export const segmentLabels: Record<string, string> = {
  dashboard: "Overview",
  marketplace: "AI Marketplace",
  models: "Models & Deployments",
  providers: "Providers",
  routing: "Routing & Fallbacks",
  "api-keys": "API Keys",
  teams: "Teams",
  organizations: "Organizations",
  members: "Members & Permissions",
  budgets: "Budgets & Limits",
  "rate-limits": "Rate Limits",
  guardrails: "Guardrails & Policies",
  usage: "Usage Analytics",
  logs: "Request Logs",
  latency: "Latency & Errors",
  costs: "Cost Analytics",
  wallet: "Wallet",
  transactions: "Transactions",
  invoices: "Invoices",
  settings: "General Settings",
  byok: "BYOK Configuration",
  admin: "Administration",
  pricing: "Pricing & Markup",
  reports: "Margins & Reports",
  refunds: "Refunds & Credits",
  reconciliation: "Reconciliation",
  "audit-logs": "Audit Logs",
}

/** Every navigable app route (used by tests and the command palette). */
export const allNavItems = navGroups.flatMap((g) => g.items.map((i) => ({ ...i, group: g.label, admin: !!g.admin })))
