"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowLeft, ArrowRight, Building2, Info, KeyRound, Users, Wallet, BarChart3 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { SectionCard } from "@/components/shared/section-card"
import { StatCard } from "@/components/shared/stat-card"
import { StatusBadge, type Tone } from "@/components/shared/status-badge"
import { IconTile } from "@/components/shared/icon-tile"
import { DataTable, Td, Th, Tr } from "@/components/shared/data-table"
import { AreaTrend } from "@/components/charts/charts"
import { DetailRow, PersonAvatar, keyStatus, relative } from "@/components/access/shared"
import { useAppState } from "@/providers/app-state"
import { RANGES, dailySeries, filterFacts, rangeAgo, totals, type RangeKey } from "@/lib/analytics"
import { CURRENT_ORG_ID } from "@/lib/gateway-data"
import { dateFmt, initials, num, compact, usd } from "@/lib/format"

const planTone: Record<string, Tone> = { Enterprise: "navy", Growth: "gold", Starter: "neutral" }

export function OrgDetail({ id }: { id: string }) {
  const { orgs, members, keys } = useAppState()
  const org = orgs.find((o) => o.id === id)
  const [range, setRange] = React.useState<Extract<RangeKey, "7d" | "30d">>("30d")
  const isOwn = id === CURRENT_ORG_ID

  const usage = React.useMemo(() => {
    if (!isOwn) return null
    return {
      series: dailySeries(filterFacts({ orgId: id, range }), rangeAgo(range)),
      period: totals(filterFacts({ orgId: id, range })),
      mtd: totals(filterFacts({ orgId: id, range: "mtd" })),
    }
  }, [id, isOwn, range])

  if (!org) {
    return (
      <div className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
        This organization was created in this session and has no detail page yet. <Link href="/admin/organizations" className="font-medium text-icon-navy underline">Back to organizations</Link>
      </div>
    )
  }

  const orgMembers = isOwn ? members.items : []
  const orgKeys = keys.filter((k) => k.orgId === id)
  const keyCounts = { active: orgKeys.filter((k) => keyStatus(k) === "active").length, revoked: orgKeys.filter((k) => keyStatus(k) === "revoked").length, expired: orgKeys.filter((k) => keyStatus(k) === "expired").length }
  const spendMtd = usage ? usage.mtd.cost : org.monthlySpend

  return (
    <div className="space-y-8">
      <h1 className="sr-only">{org.name}</h1>
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/admin/organizations"><ArrowLeft /> All organizations</Link>
      </Button>

      {/* Identity */}
      <section className="relative overflow-hidden rounded-lg border bg-card p-6 shadow-soft sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -top-20 -right-16 size-64 rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,var(--gold)_18%,transparent),transparent_70%)]" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-lg bg-[#172B4D] text-lg font-semibold text-[#D6A94D] dark:bg-icon-navy-bg">{initials(org.name)}</span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xl font-semibold tracking-tight">{org.name}</p>
                <StatusBadge status={org.status} />
                <StatusBadge tone={planTone[org.plan]} dot={false}>{org.plan}</StatusBadge>
                {isOwn && <StatusBadge tone="gold" dot={false}>Your organization</StatusBadge>}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{org.slug}.peafox.ai · {org.country} · since {dateFmt(org.created)}</p>
            </div>
          </div>
          {isOwn && (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" asChild><Link href="/usage">View usage <ArrowRight /></Link></Button>
              <Button asChild><Link href="/api-keys"><KeyRound /> API keys</Link></Button>
            </div>
          )}
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Spend · month to date" value={usd(spendMtd)} icon={Wallet} hint={isOwn ? "Nov 1 – today, all API keys" : "Platform catalogue figure"} />
        <StatCard label="Wallet balance" value={<span className={org.balance < 0 ? "text-danger" : undefined}>{usd(org.balance)}</span>} icon={Wallet} tone={org.balance < 0 ? "danger" : "navy"} hint={org.balance < 0 ? "Requests paused" : "Prepaid"} />
        <StatCard label="Members" value={isOwn ? orgMembers.filter((m) => m.status === "active").length : org.members} icon={Users} hint={isOwn ? `${orgMembers.filter((m) => m.status === "invited").length} pending invites` : `Owner: ${org.owner}`} />
        <StatCard label="Active API keys" value={isOwn ? keyCounts.active : "—"} icon={KeyRound} hint={isOwn ? `${keyCounts.revoked} revoked · ${keyCounts.expired} expired` : "Visible to the organization only"} />
      </div>

      {!isOwn && (
        <div className="flex items-start gap-3 rounded-lg border bg-info-soft/50 p-4 text-sm">
          <Info className="mt-0.5 size-4 shrink-0 text-info" />
          <p className="text-muted-foreground">Detailed usage, members and API keys are available for your own organization in this demo. Figures above for {org.name} come from the platform catalogue.</p>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-3">
        <SectionCard
          className="xl:col-span-2"
          title="Usage overview" icon={BarChart3} tone="navy"
          description={usage ? `${RANGES[range].label} · ${compact(usage.period.requests)} requests · ${usd(usage.period.cost)}` : "Catalogue figures only"}
          action={
            usage && (
              <Tabs value={range} onValueChange={(v) => setRange(v as "7d" | "30d")}>
                <TabsList aria-label="Usage range">
                  <TabsTrigger value="7d">7 days</TabsTrigger>
                  <TabsTrigger value="30d">30 days</TabsTrigger>
                </TabsList>
              </Tabs>
            )
          }
        >
          {usage ? (
            <AreaTrend data={usage.series} xKey="date" height={240} series={[{ key: "cost", label: "Spend" }]} format={(v) => usd(v, 0)} label={`${org.name} daily spend`} />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg bg-surface p-5">
                <p className="text-sm text-muted-foreground">Spend · month to date</p>
                <p className="mt-1 text-2xl font-semibold tracking-tight tabular">{usd(org.monthlySpend)}</p>
              </div>
              <div className="rounded-lg bg-surface p-5">
                <p className="text-sm text-muted-foreground">Members</p>
                <p className="mt-1 text-2xl font-semibold tracking-tight tabular">{num(org.members)}</p>
              </div>
              <p className="text-sm text-muted-foreground sm:col-span-2">Detailed usage is available for your own organization in this demo.</p>
            </div>
          )}
        </SectionCard>

        <SectionCard title="Organization" icon={Building2} tone="navy">
          <dl className="divide-y">
            <DetailRow label="Organization ID"><code className="font-mono text-xs">{org.id}</code></DetailRow>
            <DetailRow label="Owner">{org.owner}</DetailRow>
            <DetailRow label="Plan">{org.plan}</DetailRow>
            <DetailRow label="Country">{org.country}</DetailRow>
            <DetailRow label="Created">{dateFmt(org.created)}</DetailRow>
            <DetailRow label="Wallet balance">{usd(org.balance)}</DetailRow>
          </dl>
        </SectionCard>
      </div>

      {isOwn && (
        <div className="grid gap-6 xl:grid-cols-3">
          <SectionCard className="xl:col-span-2" title="Members" description={`${orgMembers.length} people · roles and account access`} icon={Users} tone="navy">
            <DataTable minWidth={520}>
              <thead>
                <tr>
                  <Th>Member</Th>
                  <Th>Role</Th>
                  <Th>Last active</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                {orgMembers.map((m) => (
                  <Tr key={m.id}>
                    <Td>
                      <div className="flex items-center gap-3">
                        <PersonAvatar name={m.name} />
                        <div className="min-w-0"><div className="font-medium">{m.name}</div><div className="text-xs text-muted-foreground">{m.email}</div></div>
                      </div>
                    </Td>
                    <Td>{m.role}</Td>
                    <Td className="text-muted-foreground">{m.status === "invited" ? "—" : relative(m.lastActive)}</Td>
                    <Td><StatusBadge tone={m.status === "invited" ? "info" : "success"}>{m.status === "invited" ? "Invited" : "Active"}</StatusBadge></Td>
                  </Tr>
                ))}
              </tbody>
            </DataTable>
          </SectionCard>
          <SectionCard fill title="API key summary" icon={KeyRound} tone="navy" action={<Button variant="ghost" size="sm" asChild><Link href="/api-keys">Manage keys <ArrowRight /></Link></Button>}>
            <div className="mb-4 grid grid-cols-3 gap-3 text-center">
              {[
                { label: "Active", value: keyCounts.active, tone: "text-success" },
                { label: "Revoked", value: keyCounts.revoked, tone: "text-muted-foreground" },
                { label: "Expired", value: keyCounts.expired, tone: "text-warning" },
              ].map((s) => (
                <div key={s.label} className="rounded-lg bg-surface p-3">
                  <div className="text-xs text-muted-foreground">{s.label}</div>
                  <div className={`text-xl font-semibold tabular ${s.tone}`}>{s.value}</div>
                </div>
              ))}
            </div>
            <ul className="flex flex-1 flex-col justify-between divide-y text-sm">
              {orgKeys.map((k) => {
                const st = keyStatus(k)
                return (
                  <li key={k.id} className="flex items-center gap-3 py-2.5">
                    <IconTile icon={KeyRound} tone={st === "active" ? "navy" : "neutral"} size="xs" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{k.name}</span>
                      <span className="block text-xs text-muted-foreground">{k.lastUsed ? `Used ${relative(k.lastUsed)}` : "Never used"}</span>
                    </span>
                    <StatusBadge status={st} />
                  </li>
                )
              })}
            </ul>
          </SectionCard>
        </div>
      )}
    </div>
  )
}
