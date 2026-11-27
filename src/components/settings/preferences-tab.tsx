"use client"

import { Bell, Globe, MonitorCog, Palette } from "lucide-react"
import * as React from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { SectionCard } from "@/components/shared/section-card"
import { ThemeSegmented } from "@/components/shared/theme-toggle"
import { useAppState } from "@/providers/app-state"

const NOTIFS = [
  { id: "billing", label: "Billing & invoices", desc: "Invoices issued, payment failures, low balance." },
  { id: "usage", label: "Usage spikes", desc: "Spend 50% above your 7-day average." },
  { id: "providers", label: "Provider incidents", desc: "Outages and degraded performance for models you use." },
  { id: "product", label: "Product updates", desc: "New models and features in the marketplace." },
  { id: "digest", label: "Weekly digest", desc: "A Monday summary of usage and spend." },
]

const TIMEZONES = ["UTC", "America/Los_Angeles", "America/New_York", "Europe/London", "Europe/Berlin", "Asia/Kolkata", "Asia/Singapore", "Australia/Sydney"]
const CURRENCIES = [
  { code: "USD", label: "US Dollar (USD)" },
  { code: "EUR", label: "Euro (EUR)" },
  { code: "GBP", label: "British Pound (GBP)" },
  { code: "INR", label: "Indian Rupee (INR)" },
  { code: "SGD", label: "Singapore Dollar (SGD)" },
]

export function PreferencesTab() {
  const [notifs, setNotifs] = React.useState<Record<string, boolean>>({ billing: true, usage: true, providers: true, product: false, digest: true })
  const [tz, setTz] = React.useState("UTC")
  const [currency, setCurrency] = React.useState("USD")
  const [display, setDisplay] = React.useState({ numbers: "en-US", dates: "MMM d, yyyy", compact: false, landing: "/dashboard", reduceCharts: false })
  const { audit } = useAppState()

  return (
    <div className="space-y-6">
      <SectionCard title="Appearance" icon={Palette} tone="gold" description="Choose how Peafox looks. System follows your device setting.">
        <ThemeSegmented />
      </SectionCard>

      <SectionCard title="Notifications" icon={Bell} tone="navy" description="Email notifications for your account.">
        <ul className="divide-y">
          {NOTIFS.map((n) => (
            <li key={n.id} className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
              <div className="min-w-0">
                <Label htmlFor={`notif-${n.id}`} className="text-sm font-medium">{n.label}</Label>
                <p className="text-[13px] text-muted-foreground">{n.desc}</p>
              </div>
              <Switch
                id={`notif-${n.id}`}
                checked={notifs[n.id]}
                onCheckedChange={(v) => {
                  setNotifs((s) => ({ ...s, [n.id]: v }))
                  toast(`${n.label} ${v ? "enabled" : "disabled"}`)
                }}
              />
            </li>
          ))}
        </ul>
      </SectionCard>

      <SectionCard title="Regional" icon={Globe} tone="navy" description="Used for dashboards, reports and invoice display.">
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="pref-tz" className="text-[13px] font-medium">Timezone</Label>
            <Select value={tz} onValueChange={setTz}>
              <SelectTrigger id="pref-tz" className="h-11 w-full rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>
                {TIMEZONES.map((t) => <SelectItem key={t} value={t}>{t.replace("_", " ")}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="pref-cur" className="text-[13px] font-medium">Default currency</Label>
            <Select value={currency} onValueChange={setCurrency}>
              <SelectTrigger id="pref-cur" className="h-11 w-full rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>
                {CURRENCIES.map((c) => <SelectItem key={c.code} value={c.code}>{c.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <p className="text-[13px] text-muted-foreground">Billing is always settled in USD.</p>
          </div>
        </div>
        <div className="mt-6 flex justify-end">
          <Button
            onClick={() => {
              toast.success("Preferences saved", { description: `${tz} · default currency ${currency}` })
              audit({ action: "Preferences updated", resource: "Regional", description: `Timezone ${tz}, default currency ${currency}.`, category: "organization" })
            }}
          >
            Save preferences
          </Button>
        </div>
      </SectionCard>

      <SectionCard title="Display" icon={MonitorCog} tone="navy" description="How numbers, dates and tables are shown to you.">
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="pref-num" className="text-[13px] font-medium">Number format</Label>
            <Select value={display.numbers} onValueChange={(v) => setDisplay((d) => ({ ...d, numbers: v }))}>
              <SelectTrigger id="pref-num" className="h-11 w-full rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="en-US">1,234.56</SelectItem>
                <SelectItem value="de-DE">1.234,56</SelectItem>
                <SelectItem value="fr-FR">1 234,56</SelectItem>
                <SelectItem value="en-IN">1,23,456.78</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="pref-date" className="text-[13px] font-medium">Date format</Label>
            <Select value={display.dates} onValueChange={(v) => setDisplay((d) => ({ ...d, dates: v }))}>
              <SelectTrigger id="pref-date" className="h-11 w-full rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="MMM d, yyyy">Nov 27, 2026</SelectItem>
                <SelectItem value="d MMM yyyy">27 Nov 2026</SelectItem>
                <SelectItem value="yyyy-MM-dd">2026-11-27</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="pref-landing" className="text-[13px] font-medium">Start page</Label>
            <Select value={display.landing} onValueChange={(v) => setDisplay((d) => ({ ...d, landing: v }))}>
              <SelectTrigger id="pref-landing" className="h-11 w-full rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="/dashboard">Overview</SelectItem>
                <SelectItem value="/marketplace">AI Marketplace</SelectItem>
                <SelectItem value="/usage">Usage Analytics</SelectItem>
                <SelectItem value="/logs">Request Logs</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <ul className="space-y-3 md:pt-6">
            <li className="flex items-center justify-between gap-4">
              <Label htmlFor="pref-compact" className="text-sm font-medium">Compact tables</Label>
              <Switch id="pref-compact" checked={display.compact} onCheckedChange={(v) => setDisplay((d) => ({ ...d, compact: v }))} />
            </li>
            <li className="flex items-center justify-between gap-4">
              <Label htmlFor="pref-charts" className="text-sm font-medium">Simplified charts</Label>
              <Switch id="pref-charts" checked={display.reduceCharts} onCheckedChange={(v) => setDisplay((d) => ({ ...d, reduceCharts: v }))} />
            </li>
          </ul>
        </div>
        <p className="mt-4 text-[13px] text-muted-foreground">Display preferences are saved for this demo session; the demo always renders amounts in USD.</p>
        <div className="mt-6 flex justify-end">
          <Button
            variant="outline"
            onClick={() => {
              toast.success("Display preferences saved", { description: `${display.numbers} · ${display.dates}${display.compact ? " · compact tables" : ""}` })
              audit({ action: "Preferences updated", resource: "Display", description: `Numbers ${display.numbers}, dates ${display.dates}, start page ${display.landing}.`, category: "organization" })
            }}
          >
            Save display
          </Button>
        </div>
      </SectionCard>
    </div>
  )
}
