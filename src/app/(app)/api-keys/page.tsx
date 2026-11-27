"use client"

import * as React from "react"
import { Ban, Copy, KeyRound, MoreHorizontal, Pencil, Plus, ShieldCheck, Terminal } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
import { PageHeader } from "@/components/shared/page-header"
import { SectionCard } from "@/components/shared/section-card"
import { StatCard } from "@/components/shared/stat-card"
import { StatusBadge, type Tone } from "@/components/shared/status-badge"
import { EmptyState } from "@/components/shared/empty-state"
import { SearchInput } from "@/components/shared/search-input"
import { CopyButton } from "@/components/shared/copy-button"
import { FormField } from "@/components/shared/form-field"
import { DataTable, Td, Th, Tr } from "@/components/shared/data-table"
import { CreateKeyDialog } from "@/components/keys/create-key-dialog"
import { useAppState } from "@/providers/app-state"
import { NOW, type ApiKey } from "@/lib/mock-data"
import { dateFmt, usd } from "@/lib/format"
import { cn } from "@/lib/utils"

type Filter = "active" | "revoked" | "all"

const envTone: Record<ApiKey["environment"], Tone> = { production: "navy", staging: "gold", development: "neutral" }

function relative(iso: string | null) {
  if (!iso) return "Never"
  const diff = NOW - new Date(iso).getTime()
  if (diff < 0) return "Just now"
  const m = Math.floor(diff / 60000)
  if (m < 60) return m <= 1 ? "Just now" : `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  return d < 30 ? `${d}d ago` : dateFmt(iso)
}

const snippet = `curl https://api.peafox.ai/v1/chat/completions \\
  -H "Authorization: Bearer pfx_live_••••••••" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "claude-sonnet",
    "messages": [{"role": "user", "content": "Hello, Peafox!"}]
  }'`

export default function ApiKeysPage() {
  const { keys, revokeKey, renameKey } = useAppState()
  const [filter, setFilter] = React.useState<Filter>("active")
  const [query, setQuery] = React.useState("")
  const [createOpen, setCreateOpen] = React.useState(false)
  const [renaming, setRenaming] = React.useState<ApiKey | null>(null)
  const [newName, setNewName] = React.useState("")
  const [renameErr, setRenameErr] = React.useState("")
  const [revoking, setRevoking] = React.useState<ApiKey | null>(null)

  const active = keys.filter((k) => k.status === "active")
  const totalSpend = active.reduce((s, k) => s + k.spend, 0)
  const nearLimit = active.filter((k) => k.monthlyLimit && k.spend / k.monthlyLimit >= 0.8).length

  const rows = keys.filter((k) => (filter === "all" ? true : k.status === filter)).filter((k) => {
    const q = query.trim().toLowerCase()
    return !q || k.name.toLowerCase().includes(q) || k.prefix.toLowerCase().includes(q) || k.environment.includes(q)
  })

  const openRename = (k: ApiKey) => {
    setRenaming(k)
    setNewName(k.name)
    setRenameErr("")
  }
  const submitRename = (e: React.FormEvent) => {
    e.preventDefault()
    if (!renaming) return
    const n = newName.trim()
    if (n.length < 3 || n.length > 40) return setRenameErr("Name must be 3–40 characters.")
    if (keys.some((k) => k.id !== renaming.id && k.name.toLowerCase() === n.toLowerCase())) return setRenameErr("A key with this name already exists.")
    renameKey(renaming.id, n)
    toast.success(`Renamed to “${n}”`)
    setRenaming(null)
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="API keys"
        description="Create and manage keys that authenticate requests to Peafox. Keys inherit your organization’s billing and limits."
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus /> Create API key
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Active keys" value={active.length} hint={`${keys.length - active.length} revoked`} icon={KeyRound} />
        <StatCard label="Spend this month" value={usd(totalSpend)} hint="Across active keys" icon={ShieldCheck} />
        <StatCard label="Near limit" value={nearLimit} hint="Keys at ≥80% of their monthly limit" icon={Ban} tone="warning" />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <SectionCard className="xl:col-span-2" bodyClassName="pt-5">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)}>
              <TabsList>
                <TabsTrigger value="active">Active</TabsTrigger>
                <TabsTrigger value="revoked">Revoked</TabsTrigger>
                <TabsTrigger value="all">All</TabsTrigger>
              </TabsList>
            </Tabs>
            <SearchInput value={query} onChange={setQuery} placeholder="Search keys…" label="Search API keys" />
          </div>

          {rows.length === 0 ? (
            <EmptyState
              icon={KeyRound}
              title={query ? "No keys match your search" : filter === "revoked" ? "No revoked keys" : "No API keys yet"}
              description={query ? "Try a different name or prefix." : "Create a key to start sending requests."}
              action={
                query ? (
                  <Button variant="outline" size="sm" onClick={() => setQuery("")}>Clear search</Button>
                ) : filter !== "revoked" ? (
                  <Button size="sm" onClick={() => setCreateOpen(true)}><Plus /> Create API key</Button>
                ) : undefined
              }
            />
          ) : (
            <DataTable minWidth={760}>
              <thead>
                <tr>
                  <Th>Name</Th>
                  <Th>Key</Th>
                  <Th>Scopes</Th>
                  <Th>Last used</Th>
                  <Th>Monthly limit</Th>
                  <Th>Status</Th>
                  <Th><span className="sr-only">Actions</span></Th>
                </tr>
              </thead>
              <tbody>
                {rows.map((k) => {
                  const ratio = k.monthlyLimit ? Math.min(100, (k.spend / k.monthlyLimit) * 100) : 0
                  const revoked = k.status === "revoked"
                  return (
                    <Tr key={k.id} className={cn(revoked && "opacity-60")}>
                      <Td>
                        <div className="font-medium">{k.name}</div>
                        <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                          <StatusBadge tone={envTone[k.environment]} dot={false}>{k.environment.charAt(0).toUpperCase() + k.environment.slice(1)}</StatusBadge>
                          Created {dateFmt(k.created)}
                        </div>
                      </Td>
                      <Td>
                        <code className="rounded-md bg-surface px-2 py-1 font-mono text-xs whitespace-nowrap">{k.prefix}••••••••</code>
                      </Td>
                      <Td>
                        <div className="flex flex-wrap gap-1">
                          {k.scopes.map((s) => (
                            <span key={s} className="rounded-md border px-1.5 py-0.5 text-[11px] text-muted-foreground">{s}</span>
                          ))}
                        </div>
                      </Td>
                      <Td className="whitespace-nowrap text-muted-foreground">{relative(k.lastUsed)}</Td>
                      <Td className="w-40">
                        {k.monthlyLimit ? (
                          <div className="space-y-1.5">
                            <div className="flex justify-between text-xs tabular">
                              <span>{usd(k.spend, 0)}</span>
                              <span className="text-muted-foreground">/ {usd(k.monthlyLimit, 0)}</span>
                            </div>
                            <Progress value={ratio} aria-label={`${Math.round(ratio)}% of monthly limit used`} className={cn("h-1.5", ratio >= 90 ? "[&>*]:bg-danger" : ratio >= 80 ? "[&>*]:bg-warning" : "[&>*]:bg-navy")} />
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">No limit · {usd(k.spend, 0)} spent</span>
                        )}
                      </Td>
                      <Td><StatusBadge status={k.status} /></Td>
                      <Td align="right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${k.name}`}>
                              <MoreHorizontal />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-44">
                            <DropdownMenuItem
                              onSelect={async () => {
                                try {
                                  await navigator.clipboard.writeText(k.prefix)
                                } catch {
                                  // ignore — demo feedback still shown
                                }
                                toast.success("Key prefix copied")
                              }}
                            >
                              <Copy /> Copy key prefix
                            </DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => openRename(k)} disabled={revoked}>
                              <Pencil /> Rename
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem variant="destructive" onSelect={() => setRevoking(k)} disabled={revoked}>
                              <Ban /> Revoke key
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </Td>
                    </Tr>
                  )
                })}
              </tbody>
            </DataTable>
          )}
        </SectionCard>

        <div className="min-w-0 space-y-6">
          <SectionCard title="Quick start" icon={Terminal} tone="navy" description="Send your first request with any marketplace model.">
            <div className="relative rounded-xl bg-[#0b0b0c] p-4 text-[#f5f5f7]">
              <div className="absolute top-2 right-2">
                <CopyButton value={snippet} label="Snippet copied" className="text-[#98989d] hover:bg-white/10 hover:text-white" />
              </div>
              <pre className="overflow-x-auto pr-8 font-mono text-[12px] leading-relaxed"><code>{snippet}</code></pre>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">Peafox uses an OpenAI-compatible request format, so most SDKs work by changing the base URL.</p>
          </SectionCard>

          <SectionCard title="Security best practices" icon={ShieldCheck} tone="success">
            <ul className="space-y-3 text-sm">
              {[
                "Store keys in a secrets manager — never commit them to source control.",
                "Use separate keys per environment and service.",
                "Set monthly spend limits on keys used by automated jobs.",
                "Rotate production keys every 90 days and revoke unused ones.",
              ].map((t) => (
                <li key={t} className="flex gap-2.5">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" />
                  <span className="text-muted-foreground">{t}</span>
                </li>
              ))}
            </ul>
          </SectionCard>
        </div>
      </div>

      <CreateKeyDialog open={createOpen} onOpenChange={setCreateOpen} />

      <Dialog open={!!renaming} onOpenChange={(o) => !o && setRenaming(null)}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={submitRename} className="space-y-6" noValidate>
            <DialogHeader>
              <DialogTitle>Rename API key</DialogTitle>
              <DialogDescription>The key secret stays the same — only its label changes.</DialogDescription>
            </DialogHeader>
            <FormField id="rename-key" label="Key name" value={newName} onChange={(e) => { setNewName(e.target.value); setRenameErr("") }} error={renameErr} autoFocus />
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setRenaming(null)}>Cancel</Button>
              <Button type="submit">Save</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!revoking} onOpenChange={(o) => !o && setRevoking(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke “{revoking?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Requests using <code className="font-mono">{revoking?.prefix}••••</code> will immediately fail with 401 Unauthorized. This can’t be undone.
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
    </div>
  )
}
