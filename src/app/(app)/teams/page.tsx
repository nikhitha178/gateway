"use client"

import * as React from "react"
import Link from "next/link"
import { Boxes, KeyRound, MoreHorizontal, Pencil, Plus, Power, Scale, Users, Wallet } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { PageHeader } from "@/components/shared/page-header"
import { SectionCard } from "@/components/shared/section-card"
import { StatCard } from "@/components/shared/stat-card"
import { StatusBadge } from "@/components/shared/status-badge"
import { EmptyState } from "@/components/shared/empty-state"
import { SearchInput } from "@/components/shared/search-input"
import { CopyButton } from "@/components/shared/copy-button"
import { DataTable, Td, Th, Tr } from "@/components/shared/data-table"
import { AreaTrend } from "@/components/charts/charts"
import { MiniStat, ModelChips, PersonAvatar, UsageBar, keyStatus } from "@/components/access/shared"
import { TeamBudgetDialog, TeamFormDialog, TeamKeysDialog, TeamMembersDialog, TeamModelsDialog } from "@/components/access/team-dialogs"
import { useAppState } from "@/providers/app-state"
import { dailySeries, filterFacts, groupBy, rangeAgo, totals } from "@/lib/analytics"
import type { Team } from "@/lib/gateway-data"
import { compact, pct, usd } from "@/lib/format"
import { cn } from "@/lib/utils"

const mtdByTeam = new Map(groupBy(filterFacts({ range: "mtd" }), "team").map((g) => [g.id, g]))
const orgMtd = totals(filterFacts({ range: "mtd" })).cost

export default function TeamsPage() {
  const { teams, members, keys, audit } = useAppState()
  const [query, setQuery] = React.useState("")
  const [formOpen, setFormOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<Team | null>(null)
  const [viewingId, setViewingId] = React.useState<string | null>(null)
  const [membersFor, setMembersFor] = React.useState<Team | null>(null)
  const [keysFor, setKeysFor] = React.useState<Team | null>(null)
  const [modelsFor, setModelsFor] = React.useState<Team | null>(null)
  const [budgetFor, setBudgetFor] = React.useState<Team | null>(null)
  const [disabling, setDisabling] = React.useState<Team | null>(null)

  const spendOf = (id: string) => mtdByTeam.get(id)?.cost ?? 0
  const memberCount = (id: string) => members.items.filter((m) => m.teamIds.includes(id)).length
  const teamKeys = (id: string) => keys.filter((k) => k.teamId === id)

  const q = query.trim().toLowerCase()
  const list = teams.items.filter((t) => !q || `${t.name} ${t.id} ${t.description}`.toLowerCase().includes(q))
  const teamTotal = teams.items.reduce((s, t) => s + spendOf(t.id), 0)
  const unassigned = orgMtd - teamTotal
  const overWarn = teams.items.filter((t) => t.status === "active" && spendOf(t.id) / t.monthlyBudget >= 0.8)

  const toggleStatus = (t: Team) => {
    const next = t.status === "active" ? "disabled" : "active"
    teams.update(t.id, { status: next })
    audit({ action: next === "disabled" ? "Team disabled" : "Team enabled", resource: t.name, description: next === "disabled" ? "Team keys rejected until re-enabled (simulated)." : "Team keys accept requests again.", category: "team" })
    if (next === "disabled") toast.warning(`${t.name} disabled`, { description: "Its API keys would be rejected (simulated)." })
    else toast.success(`${t.name} enabled`)
  }

  const viewing = viewingId ? teams.get(viewingId) ?? null : null

  return (
    <div className="space-y-8">
      <PageHeader
        title="Teams"
        description="Group people and API keys under shared model access and a monthly budget."
        actions={<Button onClick={() => { setEditing(null); setFormOpen(true) }}><Plus /> Create team</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Teams" value={teams.items.length} icon={Users} hint={`${teams.items.filter((t) => t.status === "active").length} active`} />
        <StatCard label="Team spend · MTD" value={usd(teamTotal)} icon={Wallet} hint={`Organization MTD ${usd(orgMtd)}`} />
        <StatCard label="Near or over budget" value={overWarn.length} icon={Scale} tone={overWarn.length ? "warning" : "success"} hint={overWarn.length ? overWarn.map((t) => t.name).join(", ") : "All teams under 80%"} />
        <StatCard label="Keys assigned to teams" value={`${keys.filter((k) => k.teamId && keyStatus(k) === "active").length} / ${keys.filter((k) => keyStatus(k) === "active").length}`} icon={KeyRound} hint="Active keys with a team" />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput value={query} onChange={setQuery} placeholder="Search teams…" label="Search teams" />
        <p className="text-sm text-muted-foreground">{list.length} team{list.length === 1 ? "" : "s"}</p>
      </div>

      {list.length === 0 ? (
        <EmptyState icon={Users} title={teams.items.length ? "No teams match your search" : "No teams yet"} description="Teams let you split budgets and model access by group." action={<Button onClick={() => { setEditing(null); setFormOpen(true) }}><Plus /> Create team</Button>} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {list.map((t) => {
            const spend = spendOf(t.id)
            const p = (spend / t.monthlyBudget) * 100
            const disabled = t.status === "disabled"
            return (
              <article key={t.id} className={cn("group relative flex min-w-0 flex-col gap-5 rounded-2xl border bg-card p-5 shadow-soft transition-shadow hover:shadow-lift", disabled && "opacity-75")}>
                <div className="flex items-start gap-3">
                  <span className="mt-1 size-3 shrink-0 rounded-full" style={{ background: t.color }} aria-hidden />
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate font-semibold tracking-tight">
                      <button type="button" onClick={() => setViewingId(t.id)} className="text-left hover:underline focus-visible:underline focus-visible:outline-none">{t.name}</button>
                    </h2>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <code className="truncate font-mono">{t.id}</code>
                      <CopyButton value={t.id} label="Team ID copied" size="icon-xs" />
                    </div>
                  </div>
                  <StatusBadge status={t.status} />
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${t.name}`}><MoreHorizontal /></Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <DropdownMenuItem onSelect={() => setViewingId(t.id)}><Users /> View team</DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => { setEditing(t); setFormOpen(true) }}><Pencil /> Edit</DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => setMembersFor(t)}><Users /> Add / remove members</DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => setModelsFor(t)}><Boxes /> Assign models</DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => setKeysFor(t)}><KeyRound /> Assign API keys</DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => setBudgetFor(t)}><Wallet /> Change budget</DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem variant={disabled ? "default" : "destructive"} onSelect={() => (disabled ? toggleStatus(t) : setDisabling(t))}><Power /> {disabled ? "Enable team" : "Disable team"}</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                {t.description && <p className="line-clamp-2 text-sm text-muted-foreground">{t.description}</p>}

                <dl className="grid grid-cols-3 gap-2 text-center">
                  {[
                    { label: "Members", value: memberCount(t.id), onClick: () => setMembersFor(t) },
                    { label: "API keys", value: teamKeys(t.id).length, onClick: () => setKeysFor(t) },
                    { label: "Models", value: t.models.length, onClick: () => setModelsFor(t) },
                  ].map((s) => (
                    <button key={s.label} type="button" onClick={s.onClick} className="rounded-xl bg-surface px-2 py-2.5 transition-colors hover:bg-icon-navy-bg">
                      <dt className="text-[11px] text-muted-foreground">{s.label}</dt>
                      <dd className="text-lg font-semibold tabular">{s.value}</dd>
                    </button>
                  ))}
                </dl>

                <ModelChips ids={t.models} max={3} />

                <div className="mt-auto space-y-2 border-t pt-4">
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="text-muted-foreground">Budget · month to date</span>
                    <span className={cn("font-medium tabular", p >= 100 ? "text-danger" : p >= 80 && "text-warning")}>{usd(spend)} <span className="font-normal text-muted-foreground">/ {usd(t.monthlyBudget, 0)}</span></span>
                  </div>
                  <UsageBar value={spend} max={t.monthlyBudget} label={`${t.name}: ${p.toFixed(0)}% of monthly budget used`} />
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{pct(p, 0)} used</span>
                    <button type="button" onClick={() => setBudgetFor(t)} className="font-medium text-icon-navy hover:underline">Change budget</button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <SectionCard title="Spend reconciliation" description="Month to date. Team totals add up to the organization total." icon={Scale} tone="navy">
        <DataTable minWidth={520}>
          <thead>
            <tr>
              <Th>Team</Th>
              <Th align="right">Requests</Th>
              <Th align="right">Spend</Th>
              <Th align="right">Share</Th>
            </tr>
          </thead>
          <tbody>
            {teams.items.map((t) => {
              const g = mtdByTeam.get(t.id)
              return (
                <Tr key={t.id}>
                  <Td><span className="flex items-center gap-2 font-medium"><span className="size-2 rounded-full" style={{ background: t.color }} />{t.name}</span></Td>
                  <Td align="right">{compact(g?.requests ?? 0)}</Td>
                  <Td align="right">{usd(g?.cost ?? 0)}</Td>
                  <Td align="right" className="text-muted-foreground">{pct(orgMtd ? ((g?.cost ?? 0) / orgMtd) * 100 : 0)}</Td>
                </Tr>
              )
            })}
            {Math.abs(unassigned) >= 0.01 && (
              <Tr>
                <Td className="text-muted-foreground">Keys without a team</Td>
                <Td align="right" />
                <Td align="right">{usd(unassigned)}</Td>
                <Td align="right" className="text-muted-foreground">{pct((unassigned / orgMtd) * 100)}</Td>
              </Tr>
            )}
            <Tr className="font-semibold">
              <Td>Organization total</Td>
              <Td align="right" />
              <Td align="right">{usd(orgMtd)}</Td>
              <Td align="right">100%</Td>
            </Tr>
          </tbody>
        </DataTable>
        <p className="mt-3 text-xs text-muted-foreground">Spend is attributed to the team a key belonged to when the request was made. Reassigning a key affects future spend only.</p>
      </SectionCard>

      <TeamDetailSheet team={viewing} onClose={() => setViewingId(null)} onMembers={setMembersFor} onKeys={setKeysFor} onBudget={setBudgetFor} />
      <TeamFormDialog open={formOpen} team={editing} onClose={() => setFormOpen(false)} />
      <TeamMembersDialog team={membersFor} onClose={() => setMembersFor(null)} />
      <TeamKeysDialog team={keysFor} onClose={() => setKeysFor(null)} />
      <TeamModelsDialog team={modelsFor} onClose={() => setModelsFor(null)} />
      <TeamBudgetDialog team={budgetFor} spend={budgetFor ? spendOf(budgetFor.id) : 0} onClose={() => setBudgetFor(null)} />

      <AlertDialog open={!!disabling} onOpenChange={(o) => !o && setDisabling(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disable {disabling?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              The team’s {disabling ? teamKeys(disabling.id).length : 0} API keys would be rejected until the team is enabled again. Members keep their accounts. (Simulated in this demo.)
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => { if (disabling) toggleStatus(disabling); setDisabling(null) }}>Disable team</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function TeamDetailSheet({ team, onClose, onMembers, onKeys, onBudget }: { team: Team | null; onClose: () => void; onMembers: (t: Team) => void; onKeys: (t: Team) => void; onBudget: (t: Team) => void }) {
  const { members, keys } = useAppState()
  const data = React.useMemo(() => {
    if (!team) return null
    return {
      series: dailySeries(filterFacts({ teamId: team.id, range: "30d" }), rangeAgo("30d")),
      mtd: totals(filterFacts({ teamId: team.id, range: "mtd" })),
      byModel: groupBy(filterFacts({ teamId: team.id, range: "mtd" }), "model").slice(0, 5),
    }
  }, [team])
  const teamMembers = team ? members.items.filter((m) => m.teamIds.includes(team.id)) : []
  const teamKeys = team ? keys.filter((k) => k.teamId === team.id) : []

  return (
    <Sheet open={!!team} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-xl">
        {team && data && (
          <>
            <SheetHeader className="border-b p-6">
              <div className="flex items-center gap-3">
                <span className="size-4 rounded-full" style={{ background: team.color }} aria-hidden />
                <SheetTitle>{team.name}</SheetTitle>
                <StatusBadge status={team.status} />
              </div>
              <SheetDescription>{team.description || "No description"}</SheetDescription>
            </SheetHeader>
            <div className="space-y-8 p-6">
              <div className="grid grid-cols-3 gap-3">
                <MiniStat label="Spend · MTD" value={usd(data.mtd.cost)} />
                <MiniStat label="Budget" value={usd(team.monthlyBudget, 0)} />
                <MiniStat label="Requests · MTD" value={compact(data.mtd.requests)} />
              </div>
              <UsageBar value={data.mtd.cost} max={team.monthlyBudget} />

              <section className="space-y-3">
                <h3 className="text-sm font-semibold">Daily spend · last 30 days</h3>
                {data.mtd.requests === 0 ? (
                  <p className="rounded-xl bg-surface px-4 py-8 text-center text-sm text-muted-foreground">No traffic yet — assign an API key to start tracking spend.</p>
                ) : (
                  <AreaTrend data={data.series} xKey="date" height={180} series={[{ key: "cost", label: "Spend", color: team.color }]} format={(v) => usd(v, 0)} label={`${team.name} daily spend`} />
                )}
              </section>

              {data.byModel.length > 0 && (
                <section className="space-y-2">
                  <h3 className="text-sm font-semibold">Top models · MTD</h3>
                  <ul className="divide-y text-sm">
                    {data.byModel.map((m) => (
                      <li key={m.id} className="flex items-center justify-between py-2"><span>{m.name}</span><span className="font-medium tabular">{usd(m.cost)}</span></li>
                    ))}
                  </ul>
                </section>
              )}

              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Members ({teamMembers.length})</h3>
                  <Button variant="ghost" size="sm" onClick={() => onMembers(team)}>Manage</Button>
                </div>
                {teamMembers.length === 0 ? <p className="text-sm text-muted-foreground">No members yet.</p> : (
                  <ul className="space-y-2">
                    {teamMembers.map((m) => (
                      <li key={m.id} className="flex items-center gap-3 text-sm">
                        <PersonAvatar name={m.name} />
                        <span className="min-w-0 flex-1 truncate">{m.name}</span>
                        <span className="text-xs text-muted-foreground">{m.role}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">API keys ({teamKeys.length})</h3>
                  <Button variant="ghost" size="sm" onClick={() => onKeys(team)}>Assign</Button>
                </div>
                {teamKeys.length === 0 ? <p className="text-sm text-muted-foreground">No keys assigned.</p> : (
                  <ul className="divide-y rounded-2xl border">
                    {teamKeys.map((k) => (
                      <li key={k.id} className="flex items-center gap-3 px-3 py-2.5 text-sm">
                        <KeyRound className="size-4 text-icon-navy" strokeWidth={1.75} />
                        <span className="min-w-0 flex-1 truncate font-medium">{k.name}</span>
                        <StatusBadge status={keyStatus(k)} />
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <div className="flex flex-wrap gap-2 border-t pt-6">
                <Button variant="outline" onClick={() => onBudget(team)}><Wallet /> Change budget</Button>
                <Button variant="outline" asChild><Link href="/budgets">Budgets & Limits</Link></Button>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
