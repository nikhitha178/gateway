"use client"
import { Palette, Bell, Globe } from "lucide-react"

import * as React from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { SectionCard } from "@/components/shared/section-card"
import { ThemeSegmented } from "@/components/shared/theme-toggle"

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
            <Label htmlFor="pref-cur" className="text-[13px] font-medium">Display currency</Label>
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
          <Button onClick={() => toast.success("Preferences saved", { description: `${tz} · ${currency}` })}>Save preferences</Button>
        </div>
      </SectionCard>
    </div>
  )
}
