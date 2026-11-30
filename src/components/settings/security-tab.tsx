"use client"

import * as React from "react"
import { Laptop, ShieldCheck, Smartphone, Network, MonitorSmartphone } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { SectionCard } from "@/components/shared/section-card"
import { StatusBadge } from "@/components/shared/status-badge"

const seedSessions = [
  { id: "s1", device: "MacBook Pro · Safari", location: "San Francisco, US", ip: "73.162.14.201", lastSeen: "Current session", current: true, mobile: false },
  { id: "s2", device: "iPhone 16 · Peafox web", location: "San Francisco, US", ip: "172.56.21.9", lastSeen: "2 hours ago", current: false, mobile: true },
  { id: "s3", device: "Windows · Chrome", location: "Austin, US", ip: "24.155.80.12", lastSeen: "3 days ago", current: false, mobile: false },
]

const IP_RE = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}(\/(3[0-2]|[12]?\d))?$/

export function SecurityTab() {
  const [twoFa, setTwoFa] = React.useState(true)
  const [enforce, setEnforce] = React.useState(false)
  const [sessions, setSessions] = React.useState(seedSessions)
  const [ips, setIps] = React.useState("10.0.0.0/16\n203.0.113.42")
  const [ipErr, setIpErr] = React.useState("")

  const saveIps = () => {
    const lines = ips.split("\n").map((l) => l.trim()).filter(Boolean)
    const bad = lines.filter((l) => !IP_RE.test(l))
    if (bad.length) return setIpErr(`Invalid entr${bad.length > 1 ? "ies" : "y"}: ${bad.slice(0, 3).join(", ")}`)
    setIpErr("")
    toast.success(lines.length ? `IP allowlist saved (${lines.length} rule${lines.length > 1 ? "s" : ""})` : "IP allowlist cleared — all IPs allowed")
  }

  return (
    <div className="space-y-6">
      <SectionCard title="Two-factor authentication" icon={ShieldCheck} tone="success" description="Protect sign-ins with an authenticator app or security key.">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-lg bg-success-soft text-success"><ShieldCheck className="size-4" /></span>
              <div>
                <Label htmlFor="twofa" className="text-sm font-medium">Require 2FA for my account</Label>
                <p className="text-[13px] text-muted-foreground">{twoFa ? "Enabled with authenticator app" : "Not enabled"}</p>
              </div>
            </div>
            <Switch id="twofa" checked={twoFa} onCheckedChange={(v) => { setTwoFa(v); toast(v ? "Two-factor authentication enabled" : "Two-factor authentication disabled") }} />
          </div>
          <div className="flex items-center justify-between gap-4 border-t pt-4">
            <div>
              <Label htmlFor="enforce" className="text-sm font-medium">Enforce 2FA for all members</Label>
              <p className="text-[13px] text-muted-foreground">Members without 2FA will be asked to set it up at next sign-in.</p>
            </div>
            <Switch id="enforce" checked={enforce} onCheckedChange={(v) => { setEnforce(v); toast(v ? "2FA now required for all members" : "2FA no longer enforced") }} />
          </div>
        </div>
      </SectionCard>

      <SectionCard
        title="Active sessions"
        icon={MonitorSmartphone}
        description="Devices currently signed in to your account."
        action={sessions.length > 1 ? <Button size="sm" variant="outline" onClick={() => { setSessions((s) => s.filter((x) => x.current)); toast.success("Signed out of all other sessions") }}>Sign out others</Button> : undefined}
      >
        <ul className="divide-y">
          {sessions.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-3 py-3.5 first:pt-0 last:pb-0">
              <span className="grid size-10 place-items-center rounded-lg bg-surface text-muted-foreground">
                {s.mobile ? <Smartphone className="size-4" /> : <Laptop className="size-4" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 text-sm font-medium">{s.device}{s.current && <StatusBadge status="active" dot={false}>This device</StatusBadge>}</p>
                <p className="text-[13px] text-muted-foreground">{s.location} · {s.ip} · {s.lastSeen}</p>
              </div>
              {!s.current && (
                <Button size="sm" variant="ghost" onClick={() => { setSessions((l) => l.filter((x) => x.id !== s.id)); toast.success("Session revoked") }}>Revoke</Button>
              )}
            </li>
          ))}
        </ul>
      </SectionCard>

      <SectionCard title="IP allowlist" icon={Network} tone="navy" description="Restrict API and console access to these IPv4 addresses or CIDR ranges. Leave empty to allow all.">
        <div className="space-y-2">
          <Label htmlFor="ip-list" className="sr-only">Allowed IP addresses</Label>
          <Textarea id="ip-list" rows={5} value={ips} onChange={(e) => { setIps(e.target.value); setIpErr("") }} aria-invalid={!!ipErr} aria-describedby="ip-help" className="rounded-lg font-mono text-[13px]" placeholder={"192.168.1.0/24\n203.0.113.42"} />
          <p id="ip-help" className={`text-[13px] ${ipErr ? "text-danger" : "text-muted-foreground"}`} role={ipErr ? "alert" : undefined}>{ipErr || "One address or range per line."}</p>
        </div>
        <div className="mt-4 flex justify-end">
          <Button onClick={saveIps}>Save allowlist</Button>
        </div>
      </SectionCard>
    </div>
  )
}
