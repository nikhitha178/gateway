"use client"

import * as React from "react"
import { Ban, CalendarClock, Copy, Eye, KeyRound, MoreHorizontal, Pencil, Plus, RefreshCw, ShieldCheck, Terminal, Trash2, TriangleAlert, Wallet } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { PageHeader } from "@/components/shared/page-header"
import { SectionCard } from "@/components/shared/section-card"
import { StatCard } from "@/components/shared/stat-card"
import { StatusBadge } from "@/components/shared/status-badge"
import { EmptyState } from "@/components/shared/empty-state"
import { SearchInput } from "@/components/shared/search-input"
import { CopyButton } from "@/components/shared/copy-button"
import { DataTable, Td, Th, Tr } from "@/components/shared/data-table"
import { Pagination, usePagination } from "@/components/shared/pagination"
import { CreateKeyDialog } from "@/components/keys/create-key-dialog"
import { EditKeyDialog } from "@/components/keys/edit-key-dialog"
import { KeyDetailSheet } from "@/components/keys/key-detail-sheet"
import { SecretReveal } from "@/components/keys/secret-reveal"
import { ModelChips, UsageBar, daysToExpiry, envTone, keyStatus, relative } from "@/components/access/shared"
import { useAppState } from "@/providers/app-state"
import { filterFacts, groupBy, totals } from "@/lib/analytics"
import type { VirtualKey } from "@/lib/gateway-data"
import { orgs } from "@/lib/mock-data"
import { compact, num, usd } from "@/lib/format"
import { cn } from "@/lib/utils"

type StatusFilter = "active" | "revoked" | "expired" | "all"

const snippet = `curl https://api.peafox.ai/v1/chat/completions \\
  -H "Authorization: Bearer pfx_live_••••••••" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "chat-default",
    "messages": [{"role": "user", "content": "Hello, Peafox!"}]
  }'`

/** Month-to-date spend per key, computed once from the shared usage dataset. */
const mtdByKey = new Map(groupBy(filterFacts({ range: "mtd" }), "key").map((g) => [g.id, g]))
const orgMtd = totals(filterFacts({ range: "mtd" }))

export default function ApiKeysPage() {
  const { keys, teams, revokeKey, rotateKey, deleteKey } = useAppState()
  const [status, setStatus] = React.useState<StatusFilter>("active")
  const [query, setQuery] = React.useState("")
  const [team, setTeam] = React.useState("all")
  const [env, setEnv] = React.useState("all")
  const [createOpen, setCreateOpen] = React.useState(false)
  const [viewing, setViewing] = React.useState<VirtualKey | null>(null)
  const [editing, setEditing] = React.useState<VirtualKey | null>(null)
  const [rotating, setRotating] = React.useState<VirtualKey | null>(null)
  const [rotated, setRotated] = React.useState<{ name: string; secret: string } | null>(null)
  const [revoking, setRevoking] = React.useState<VirtualKey | null>(null)
  const [deleting, setDeleting] = React.useState<VirtualKey | null>(null)
  const [deleteConfirm, setDeleteConfirm] = React.useState("")

  const spendOf = (k: VirtualKey) => mtdByKey.get(k.id)?.cost ?? 0
  const withStatus = keys.map((k) => ({ k, s: keyStatus(k) }))
  const counts = {
    active: withStatus.filter((x) => x.s === "active").length,
    revoked: withStatus.filter((x) => x.s === "revoked").length,
    expired: withStatus.filter((x) => x.s === "expired").length,
    all: keys.length,
  }

  const q = query.trim().toLowerCase()
  const filtered = withStatus
    .filter((x) => status === "all" || x.s === status)
    .filter((x) => team === "all" || (team === "none" ? !x.k.teamId : x.k.teamId === team))
    .filter((x) => env === "all" || x.k.environment === env)
    .filter((x) => !q || `${x.k.name} ${x.k.prefix} ${x.k.owner} ${teams.get(x.k.teamId ?? "")?.name ?? ""} ${x.k.models.join(" ")}`.toLowerCase().includes(q))
  const page = usePagination(filtered, 8)

  const activeKeys = withStatus.filter((x) => x.s === "active").map((x) => x.k)
  const keySpendTotal = keys.reduce((s, k) => s + spendOf(k), 0)
  const nearBudget = activeKeys.filter((k) => k.budget && spendOf(k) / k.budget >= 0.8)
  const expiringSoon = activeKeys.filter((k) => {
    const d = daysToExpiry(k)
    return d !== null && d >= 0 && d <= 30
  })

  // keep the open sheet in sync with edits
  const viewingLive = viewing ? keys.find((k) => k.id === viewing.id) ?? null : null

  const clearFilters = () => {
    setQuery("")
    setTeam("all")
    setEnv("all")
    setStatus("all")
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="API Keys"
        description="Create keys for your apps, choose which models each key can use, and track spend against an optional monthly budget."
        actions={<Button onClick={() => setCreateOpen(true)}><Plus /> Create key</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active keys" value={counts.active} icon={KeyRound} hint={`${counts.revoked} revoked · ${counts.expired} expired`} />
        <StatCard label="Spend across keys · MTD" value={usd(keySpendTotal)} icon={Wallet} hint={Math.abs(keySpendTotal - orgMtd.cost) < 0.01 ? "Matches organization MTD spend" : `Org MTD ${usd(orgMtd.cost)}`} />
        <StatCard label="Near budget" value={nearBudget.length} icon={TriangleAlert} tone={nearBudget.length ? "warning" : "success"} hint={nearBudget.length ? nearBudget.map((k) => k.name).join(", ") : "All keys under 80% of budget"} />
        <StatCard label="Expiring in 30 days" value={expiringSoon.length} icon={CalendarClock} tone={expiringSoon.length ? "warning" : "navy"} hint={expiringSoon.length ? expiringSoon.map((k) => k.name).join(", ") : "No keys expiring soon"} />
      </div>

      <SectionCard
        title="Virtual keys"
        icon={KeyRound}
        description={`${filtered.length} of ${keys.length} keys`}
        action={
          <Tabs value={status} onValueChange={(v) => { setStatus(v as StatusFilter); page.setPage(1) }} className="relative max-w-full overflow-x-auto">
            <TabsList aria-label="Filter keys by status">
              <TabsTrigger value="active">Active <span className="text-muted-foreground tabular">{counts.active}</span></TabsTrigger>
              <TabsTrigger value="revoked">Revoked <span className="text-muted-foreground tabular">{counts.revoked}</span></TabsTrigger>
              <TabsTrigger value="expired">Expired <span className="text-muted-foreground tabular">{counts.expired}</span></TabsTrigger>
              <TabsTrigger value="all">All</TabsTrigger>
            </TabsList>
          </Tabs>
        }
      >
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
          <SearchInput value={query} onChange={(v) => { setQuery(v); page.setPage(1) }} placeholder="Search name, owner, team, model…" label="Search keys" className="sm:w-80" />
          <Select value={team} onValueChange={(v) => { setTeam(v); page.setPage(1) }}>
            <SelectTrigger aria-label="Filter by team" className="h-9 w-full rounded-lg sm:w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All teams</SelectItem>
              <SelectItem value="none">No team</SelectItem>
              {teams.items.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={env} onValueChange={(v) => { setEnv(v); page.setPage(1) }}>
            <SelectTrigger aria-label="Filter by environment" className="h-9 w-full rounded-lg sm:w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All environments</SelectItem>
              <SelectItem value="production">Production</SelectItem>
              <SelectItem value="staging">Staging</SelectItem>
              <SelectItem value="development">Development</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={KeyRound}
            title={keys.length === 0 ? "No API keys yet" : "No keys match these filters"}
            description={keys.length === 0 ? "Create a virtual key to start sending requests through the gateway." : "Try another status, team or search term."}
            action={keys.length === 0 ? <Button onClick={() => setCreateOpen(true)}><Plus /> Create key</Button> : <Button variant="outline" onClick={clearFilters}>Clear filters</Button>}
          />
        ) : (
          <>
            <DataTable minWidth={1240}>
              <thead>
                <tr>
                  <Th>Key</Th>
                  <Th>Owner · team</Th>
                  <Th>Allowed models</Th>
                  <Th>Permissions</Th>
                  <Th className="w-44">Budget · MTD</Th>
                  <Th align="right">Rate limits</Th>
                  <Th>Last used</Th>
                  <Th>Expires</Th>
                  <Th>Status</Th>
                  <Th><span className="sr-only">Actions</span></Th>
                </tr>
              </thead>
              <tbody>
                {page.slice.map(({ k, s }) => {
                  const spend = spendOf(k)
                  const exp = daysToExpiry(k)
                  const t = teams.get(k.teamId ?? "")
                  const usable = s === "active"
                  return (
                    <Tr key={k.id} onClick={() => setViewing(k)} label={`View ${k.name}`} className={cn(!usable && "opacity-70")}>
                      <Td>
                        <div className="font-medium">{k.name}</div>
                        <div className="mt-0.5 flex items-center gap-1.5">
                          <code className="font-mono text-xs text-muted-foreground">{k.prefix}••••</code>
                          <StatusBadge tone={envTone[k.environment]} dot={false} className="px-1.5 py-0 text-[10px]">{k.environment}</StatusBadge>
                        </div>
                      </Td>
                      <Td>
                        <div className="whitespace-nowrap">{k.owner}</div>
                        <div className="text-xs whitespace-nowrap text-muted-foreground">{t?.name ?? "No team"} · {orgs.find((o) => o.id === k.orgId)?.name}</div>
                      </Td>
                      <Td><ModelChips ids={k.models} /></Td>
                      <Td className="text-xs text-muted-foreground">{k.permissions.join(", ")}</Td>
                      <Td>
                        <div className="mb-1.5 flex items-baseline justify-between gap-2 text-xs">
                          <span className="font-medium tabular">{usd(spend)}</span>
                          <span className="text-muted-foreground tabular">{k.budget ? `of ${usd(k.budget, 0)}` : "no limit"}</span>
                        </div>
                        <UsageBar value={spend} max={k.budget} label={k.budget ? `${Math.round((spend / k.budget) * 100)}% of ${k.name} budget used` : undefined} />
                      </Td>
                      <Td align="right" className="text-xs whitespace-nowrap">
                        <div>{k.rpm ? `${num(k.rpm)} RPM` : "— RPM"}</div>
                        <div className="text-muted-foreground">{k.tpm ? `${compact(k.tpm)} TPM` : "— TPM"}</div>
                      </Td>
                      <Td className="whitespace-nowrap text-muted-foreground">{relative(k.lastUsed)}</Td>
                      <Td className="whitespace-nowrap">
                        {exp === null ? (
                          <span className="text-muted-foreground">Never</span>
                        ) : exp < 0 ? (
                          <StatusBadge tone="danger">Expired</StatusBadge>
                        ) : exp <= 30 ? (
                          <StatusBadge tone="warning">In {exp}d</StatusBadge>
                        ) : (
                          <span className="text-muted-foreground">In {exp}d</span>
                        )}
                      </Td>
                      <Td><StatusBadge status={s} /></Td>
                      <Td align="right">
                        <div onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${k.name}`}><MoreHorizontal /></Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuItem onSelect={() => setViewing(k)}><Eye /> View details</DropdownMenuItem>
                              <DropdownMenuItem
                                onSelect={async () => {
                                  try { await navigator.clipboard.writeText(k.prefix) } catch { /* clipboard blocked */ }
                                  toast.success("Key prefix copied", { description: "Full secrets are only shown at creation or rotation." })
                                }}
                              >
                                <Copy /> Copy key prefix
                              </DropdownMenuItem>
                              <DropdownMenuItem disabled={!usable} onSelect={() => setEditing(k)}><Pencil /> Edit</DropdownMenuItem>
                              <DropdownMenuItem disabled={!usable} onSelect={() => setRotating(k)}><RefreshCw /> Rotate secret</DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem variant="destructive" disabled={!usable} onSelect={() => setRevoking(k)}><Ban /> Revoke</DropdownMenuItem>
                              <DropdownMenuItem variant="destructive" onSelect={() => { setDeleteConfirm(""); setDeleting(k) }}><Trash2 /> Delete</DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </Td>
                    </Tr>
                  )
                })}
              </tbody>
            </DataTable>
            <Pagination {...page} />
          </>
        )}
      </SectionCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard fill title="Quick start" icon={Terminal} tone="navy" description="Call a routed model alias with any virtual key.">
          <div className="relative rounded-lg bg-[#0b0b0c] p-4 text-[#f5f5f7]">
            <div className="absolute top-2 right-2">
              <CopyButton value={snippet} label="Snippet copied" className="text-[#98989d] hover:bg-white/10 hover:text-white" />
            </div>
            <pre className="relative overflow-x-auto pr-8 font-mono text-[12px] leading-relaxed"><code>{snippet}</code></pre>
          </div>
          <p className="mt-auto pt-3 text-xs text-muted-foreground">OpenAI-compatible format. In this demo no request is ever sent and demo keys can’t authenticate.</p>
        </SectionCard>

        <SectionCard fill title="Security best practices" icon={ShieldCheck} tone="success">
          <ul className="flex flex-1 flex-col justify-between gap-3 text-sm">
            {[
              "Give each service and environment its own key with only the models it needs.",
              "Set a monthly budget and RPM/TPM limits on keys used by automated jobs.",
              "Rotate production keys every 90 days; set an expiration on temporary keys.",
              "Revoke unused keys — revoked and expired keys keep their history for audits.",
            ].map((t) => (
              <li key={t} className="flex gap-2.5">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" strokeWidth={1.75} />
                <span className="text-muted-foreground">{t}</span>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>

      <CreateKeyDialog open={createOpen} onOpenChange={setCreateOpen} />
      <EditKeyDialog k={editing} onClose={() => setEditing(null)} />
      <KeyDetailSheet
        k={viewingLive}
        onClose={() => setViewing(null)}
        onEdit={(k) => setEditing(k)}
        onRotate={(k) => setRotating(k)}
        onRevoke={(k) => setRevoking(k)}
      />

      {/* Rotate */}
      <AlertDialog open={!!rotating} onOpenChange={(o) => !o && setRotating(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Rotate “{rotating?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              A new secret is issued and <code className="font-mono">{rotating?.prefix}••••</code> stops working. Budgets, limits and history are kept.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (!rotating) return
                const secret = rotateKey(rotating.id)
                setRotated({ name: rotating.name, secret })
                setRotating(null)
                toast.success(`“${rotating.name}” rotated`)
              }}
            >
              Rotate secret
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={!!rotated} onOpenChange={(o) => !o && setRotated(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>New secret for “{rotated?.name}”</DialogTitle>
            <DialogDescription>Update your services with this secret. It’s shown only once.</DialogDescription>
          </DialogHeader>
          {rotated && <SecretReveal secret={rotated.secret} />}
          <DialogFooter>
            <Button onClick={() => setRotated(null)}>I’ve saved it</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Revoke */}
      <AlertDialog open={!!revoking} onOpenChange={(o) => !o && setRevoking(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke “{revoking?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Requests using <code className="font-mono">{revoking?.prefix}••••</code> will be rejected with 401. The key and its history stay visible. This can’t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (!revoking) return
                revokeKey(revoking.id)
                toast.success(`“${revoking.name}” revoked`)
                setRevoking(null)
              }}
            >
              Revoke key
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete */}
      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          {deleting && (() => {
            const live = keyStatus(deleting) === "active"
            const ok = !live || deleteConfirm === deleting.name
            return (
              <>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete “{deleting.name}”?</AlertDialogTitle>
                  <AlertDialogDescription>
                    {live
                      ? "This key is still active. Deleting it immediately blocks its requests and removes it from this list. Usage history remains in analytics."
                      : "The key is removed from this list. Its usage history remains in analytics and the audit log."}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                {live && (
                  <div className="space-y-2">
                    <Label htmlFor="delete-key-confirm" className="text-[13px]">Type <span className="font-mono">{deleting.name}</span> to confirm</Label>
                    <Input id="delete-key-confirm" value={deleteConfirm} onChange={(e) => setDeleteConfirm(e.target.value)} autoComplete="off" className="h-10 rounded-lg" />
                  </div>
                )}
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    variant="destructive"
                    disabled={!ok}
                    onClick={(e) => {
                      if (!ok) {
                        e.preventDefault()
                        return
                      }
                      deleteKey(deleting.id)
                      if (viewing?.id === deleting.id) setViewing(null)
                      toast.success(`“${deleting.name}” deleted`)
                      setDeleting(null)
                    }}
                  >
                    Delete key
                  </AlertDialogAction>
                </AlertDialogFooter>
              </>
            )
          })()}
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
