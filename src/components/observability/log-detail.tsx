"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowRight, CircleCheck, CircleX, EyeOff, Lock, RefreshCw, Route } from "lucide-react"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { CopyButton } from "@/components/shared/copy-button"
import { StatusBadge } from "@/components/shared/status-badge"
import { ProviderAvatar } from "@/components/shared/provider-avatar"
import { IconTile } from "@/components/shared/icon-tile"
import { routingConfigs, strategyMeta, teamById, type RequestLog } from "@/lib/gateway-data"
import { modelById, providerById } from "@/lib/mock-data"
import { dateTimeFmt, num, usd } from "@/lib/format"
import { cn } from "@/lib/utils"

export const statusText: Record<number, string> = { 200: "OK", 400: "Bad request", 401: "Unauthorized", 408: "Timeout", 429: "Rate limited", 500: "Provider error", 503: "Unavailable" }

function Row({ label, children, mono }: { label: string; children: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2 text-sm">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className={cn("min-w-0 truncate text-right font-medium", mono && "font-mono text-xs")}>{children}</dd>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-1">
      <h3 className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">{title}</h3>
      <dl className="divide-y rounded-xl border bg-card px-3">{children}</dl>
    </section>
  )
}

export function LogDetail({ log, onOpenChange }: { log: RequestLog | null; onOpenChange: (open: boolean) => void }) {
  const [reveal, setReveal] = React.useState(false)
  React.useEffect(() => setReveal(false), [log?.id])
  const route = log ? routingConfigs.find((r) => r.id === log.routeId) : undefined
  const model = log ? modelById(log.model) : undefined
  const ok = log?.status === 200

  return (
    <Sheet open={!!log} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 overflow-y-auto p-0 sm:max-w-lg">
        {log && model && (
          <>
            <SheetHeader className="border-b px-5 py-4">
              <SheetTitle className="flex items-center gap-2 pr-8">
                <span className="truncate font-mono text-base">{log.id}</span>
                <StatusBadge status={String(log.status)}>
                  {log.status} {statusText[log.status]}
                </StatusBadge>
              </SheetTitle>
              <SheetDescription>{dateTimeFmt(log.time)} UTC · simulated request from the recent sample</SheetDescription>
            </SheetHeader>

            <div className="space-y-5 px-5 py-5">
              <Section title="Request metadata">
                <Row label="Request ID" mono>
                  <span className="inline-flex items-center gap-1">
                    {log.id}
                    <CopyButton value={log.id} size="icon-xs" label="Request ID copied" />
                  </span>
                </Row>
                <Row label="Timestamp">{new Date(log.time).toISOString().replace("T", " ").slice(0, 19)} UTC</Row>
                <Row label="Endpoint" mono>{log.endpoint}</Row>
                <Row label="API key">
                  <span className="inline-flex items-center gap-1">
                    {log.keyName}
                    <CopyButton value={log.keyId} size="icon-xs" label="Key ID copied" />
                  </span>
                </Row>
                <Row label="Team">{teamById(log.teamId)?.name ?? "—"}</Row>
              </Section>

              <Section title="Model & provider">
                <Row label="Model served">
                  <Link href={`/marketplace/${model.id}`} className="hover:underline">
                    {model.name}
                  </Link>
                </Row>
                <Row label="Provider">
                  <span className="inline-flex items-center gap-1.5">
                    <ProviderAvatar providerId={log.providerId} size="sm" /> {providerById(log.providerId).name}
                  </span>
                </Row>
                <Row label="Status">
                  <StatusBadge status={String(log.status)}>
                    {log.status} {statusText[log.status]}
                  </StatusBadge>
                </Row>
              </Section>

              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: "Latency", value: `${num(log.latency)} ms` },
                  { label: "Time to first token", value: ok ? `${num(log.ttft)} ms` : "—" },
                  { label: "Tokens (in / out)", value: `${num(log.tokensIn)} / ${num(log.tokensOut)}` },
                  { label: "Cost", value: usd(log.cost, 5) },
                ].map((s) => (
                  <div key={s.label} className="rounded-xl bg-surface px-3 py-2.5">
                    <p className="text-xs text-muted-foreground">{s.label}</p>
                    <p className="mt-0.5 font-semibold tabular">{s.value}</p>
                  </div>
                ))}
              </div>
              <p className="-mt-2 text-xs text-muted-foreground">Total tokens: {num(log.tokensIn + log.tokensOut)}</p>

              <Section title="Routing">
                <Row label="Route">{route ? `${route.name} (${route.alias})` : "Direct"}</Row>
                <Row label="Strategy">{strategyMeta[log.strategy].label}</Row>
                <Row label="Retries">{log.retries}</Row>
              </Section>

              <section className="space-y-2">
                <h3 className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">Attempt chain</h3>
                <ol className="flex flex-wrap items-center gap-2 rounded-xl border bg-card p-3 text-sm">
                  <li className="inline-flex items-center gap-1.5 rounded-lg bg-surface px-2.5 py-1.5">
                    <Route className="size-3.5 text-icon-navy" aria-hidden /> {route?.alias ?? "request"}
                  </li>
                  {log.fallbackFrom && (
                    <>
                      <ArrowRight className="size-3.5 text-muted-foreground" aria-hidden />
                      <li className="inline-flex items-center gap-1.5 rounded-lg bg-danger-soft px-2.5 py-1.5 text-danger">
                        <CircleX className="size-3.5" aria-hidden /> {modelById(log.fallbackFrom)?.name}
                      </li>
                    </>
                  )}
                  <ArrowRight className="size-3.5 text-muted-foreground" aria-hidden />
                  <li className={cn("inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5", ok ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>
                    {ok ? <CircleCheck className="size-3.5" aria-hidden /> : <CircleX className="size-3.5" aria-hidden />} {model.name}
                  </li>
                </ol>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <RefreshCw className="size-3" aria-hidden />
                  {log.fallbackFrom
                    ? `Primary failed; served by fallback after ${log.retries} ${log.retries === 1 ? "retry" : "retries"}.`
                    : ok
                      ? log.retries
                        ? `Succeeded after ${log.retries} ${log.retries === 1 ? "retry" : "retries"}.`
                        : "Served by the first model attempted."
                      : `Failed after ${log.retries} ${log.retries === 1 ? "retry" : "retries"}; no fallback succeeded.`}
                </p>
              </section>

              <section className="space-y-3 rounded-xl border border-dashed p-4">
                <div className="flex items-start gap-3">
                  <IconTile icon={EyeOff} tone="neutral" />
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-sm font-medium">Prompt and response content not logged</p>
                    <p className="text-xs text-muted-foreground">Content logging is off for this organization. Only metadata, token counts and cost are retained. In this demo no real content exists.</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Switch id="reveal" checked={reveal} onCheckedChange={setReveal} />
                  <Label htmlFor="reveal" className="text-sm">Reveal sample payload (redacted)</Label>
                </div>
                {reveal && (
                  <div className="relative">
                    <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-warning-soft px-2 py-0.5 text-[10px] font-semibold text-warning">
                      <Lock className="size-3" aria-hidden /> Redacted
                    </span>
                    <pre className="relative overflow-x-auto rounded-lg bg-surface p-3 font-mono text-[11px] leading-relaxed">{JSON.stringify(
                      {
                        model: route?.alias ?? log.model,
                        messages: [{ role: "user", content: "[REDACTED — content logging disabled]" }],
                        response: ok ? { role: "assistant", content: "[REDACTED]" } : { error: { code: log.status, message: statusText[log.status] } },
                        usage: { prompt_tokens: log.tokensIn, completion_tokens: log.tokensOut },
                      },
                      null,
                      2,
                    )}</pre>
                  </div>
                )}
              </section>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
