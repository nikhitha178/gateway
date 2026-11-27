"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowRight, Ban, KeyRound, Pencil, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AreaTrend } from "@/components/charts/charts"
import { StatusBadge } from "@/components/shared/status-badge"
import { ProviderAvatar } from "@/components/shared/provider-avatar"
import { IconTile } from "@/components/shared/icon-tile"
import { DetailRow, MiniStat, ModelChips, UsageBar, daysToExpiry, envTone, keyStatus, relative } from "@/components/access/shared"
import { useAppState } from "@/providers/app-state"
import { dailySeries, filterFacts, groupBy, rangeAgo, totals } from "@/lib/analytics"
import { requestLogs, type VirtualKey } from "@/lib/gateway-data"
import { modelById, orgs } from "@/lib/mock-data"
import { compact, dateFmt, dateTimeFmt, num, usd } from "@/lib/format"

export function KeyDetailSheet({ k, onClose, onEdit, onRotate, onRevoke }: { k: VirtualKey | null; onClose: () => void; onEdit: (k: VirtualKey) => void; onRotate: (k: VirtualKey) => void; onRevoke: (k: VirtualKey) => void }) {
  const { teams } = useAppState()
  const [metric, setMetric] = React.useState<"cost" | "requests">("cost")

  const data = React.useMemo(() => {
    if (!k) return null
    const facts = filterFacts({ keyId: k.id, range: "30d" })
    return {
      series: dailySeries(facts, rangeAgo("30d")),
      t30: totals(facts),
      mtd: totals(filterFacts({ keyId: k.id, range: "mtd" })),
      byModel: groupBy(filterFacts({ keyId: k.id, range: "mtd" }), "model"),
      logs: requestLogs.filter((l) => l.keyId === k.id).slice(0, 6),
    }
  }, [k])

  const status = k ? keyStatus(k) : "active"
  const exp = k ? daysToExpiry(k) : null
  const team = k ? teams.get(k.teamId ?? "") : undefined

  return (
    <Sheet open={!!k} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-xl">
        {k && data && (
          <>
            <SheetHeader className="border-b p-6">
              <div className="flex items-center gap-3">
                <IconTile icon={KeyRound} tone="navy" size="lg" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <SheetTitle className="truncate">{k.name}</SheetTitle>
                    <StatusBadge status={status} />
                  </div>
                  <SheetDescription className="font-mono">{k.prefix}••••••••</SheetDescription>
                </div>
              </div>
              {status === "active" && (
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => onEdit(k)}><Pencil /> Edit</Button>
                  <Button size="sm" variant="outline" onClick={() => onRotate(k)}><RefreshCw /> Rotate</Button>
                  <Button size="sm" variant="outline" className="text-danger hover:text-danger" onClick={() => onRevoke(k)}><Ban /> Revoke</Button>
                </div>
              )}
            </SheetHeader>

            <div className="space-y-8 p-6">
              <div className="grid grid-cols-3 gap-3">
                <MiniStat label="Spend · MTD" value={usd(data.mtd.cost)} />
                <MiniStat label="Requests · 30d" value={compact(data.t30.requests)} />
                <MiniStat label="Error rate · 30d" value={`${data.t30.errorRate.toFixed(2)}%`} />
              </div>

              {k.budget && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Monthly budget</span>
                    <span className="font-medium tabular">{usd(data.mtd.cost)} / {usd(k.budget, 0)}</span>
                  </div>
                  <UsageBar value={data.mtd.cost} max={k.budget} />
                </div>
              )}

              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold">Last 30 days</h3>
                  <Tabs value={metric} onValueChange={(m) => setMetric(m as "cost" | "requests")}>
                    <TabsList aria-label="Key chart metric">
                      <TabsTrigger value="cost">Spend</TabsTrigger>
                      <TabsTrigger value="requests">Requests</TabsTrigger>
                    </TabsList>
                  </Tabs>
                </div>
                {data.t30.requests === 0 ? (
                  <p className="rounded-xl bg-surface px-4 py-8 text-center text-sm text-muted-foreground">No traffic recorded for this key yet.</p>
                ) : (
                  <AreaTrend data={data.series} xKey="date" height={200} series={[{ key: metric, label: metric === "cost" ? "Spend" : "Requests" }]} format={metric === "cost" ? (v) => usd(v, 0) : (v) => compact(v)} label={`${k.name} ${metric} over the last 30 days`} />
                )}
              </section>

              <dl className="divide-y">
                <DetailRow label="Owner">{k.owner}</DetailRow>
                <DetailRow label="Team">{team?.name ?? "—"}</DetailRow>
                <DetailRow label="Organization">{orgs.find((o) => o.id === k.orgId)?.name ?? k.orgId}</DetailRow>
                <DetailRow label="Environment"><StatusBadge tone={envTone[k.environment]} dot={false}>{k.environment}</StatusBadge></DetailRow>
                <DetailRow label="Allowed models"><div className="flex justify-end"><ModelChips ids={k.models} max={6} /></div></DetailRow>
                <DetailRow label="Permissions">{k.permissions.join(", ")}</DetailRow>
                <DetailRow label="Rate limits">{k.rpm ? `${num(k.rpm)} RPM` : "No RPM limit"} · {k.tpm ? `${compact(k.tpm)} TPM` : "no TPM limit"}</DetailRow>
                <DetailRow label="Created">{dateFmt(k.created)}</DetailRow>
                <DetailRow label="Last used">{relative(k.lastUsed)}</DetailRow>
                <DetailRow label="Expires">{k.expires ? `${dateFmt(k.expires)}${exp !== null && exp >= 0 ? ` · in ${exp}d` : ""}` : "Never"}</DetailRow>
              </dl>

              <section className="space-y-3">
                <h3 className="text-sm font-semibold">Models used · month to date</h3>
                {data.byModel.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No usage this month.</p>
                ) : (
                  <ul className="space-y-2.5">
                    {data.byModel.map((m) => (
                      <li key={m.id} className="space-y-1.5">
                        <div className="flex items-center gap-2 text-sm">
                          <ProviderAvatar providerId={modelById(m.id)!.providerId} size="sm" />
                          <span className="min-w-0 flex-1 truncate font-medium">{m.name}</span>
                          <span className="text-xs text-muted-foreground tabular">{compact(m.requests)} req</span>
                          <span className="w-20 text-right font-medium tabular">{usd(m.cost)}</span>
                        </div>
                        <div className="h-1 overflow-hidden rounded-full bg-surface" aria-hidden>
                          <div className="h-full rounded-full bg-gold" style={{ width: `${m.share}%` }} />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Recent requests <span className="font-normal text-muted-foreground">(sample)</span></h3>
                  <Button variant="ghost" size="sm" asChild><Link href="/logs">All logs <ArrowRight /></Link></Button>
                </div>
                {data.logs.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No recent requests in the log sample.</p>
                ) : (
                  <ul className="divide-y rounded-2xl border">
                    {data.logs.map((l) => (
                      <li key={l.id} className="flex items-center gap-3 px-3 py-2.5 text-sm">
                        <StatusBadge status={String(l.status)}>{l.status}</StatusBadge>
                        <span className="min-w-0 flex-1 truncate">{modelById(l.model)?.name}</span>
                        <span className="hidden text-xs text-muted-foreground tabular sm:inline">{l.latency} ms</span>
                        <span className="text-xs text-muted-foreground tabular">{dateTimeFmt(l.time)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
