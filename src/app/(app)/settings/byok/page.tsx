"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowLeft, CircleAlert, CircleCheck, KeySquare, Loader2, MoreHorizontal, Pencil, PlugZap, Plus, ShieldAlert, ShieldCheck, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { PageHeader } from "@/components/shared/page-header"
import { SectionCard } from "@/components/shared/section-card"
import { StatCard } from "@/components/shared/stat-card"
import { StatusBadge } from "@/components/shared/status-badge"
import { EmptyState } from "@/components/shared/empty-state"
import { ProviderAvatar } from "@/components/shared/provider-avatar"
import { FormField } from "@/components/shared/form-field"
import { DataTable, Td, Th, Tr } from "@/components/shared/data-table"
import { useAppState } from "@/providers/app-state"
import { orgs, providerById, providers } from "@/lib/mock-data"
import { type ByokCredential } from "@/lib/gateway-data"
import { dateFmt } from "@/lib/format"

const PREFIX: Record<string, string> = { openai: "sk-", anthropic: "sk-ant-", google: "svc-", mistral: "ms-", meta: "tg-", cohere: "co-", deepseek: "ds-" }
const PLACEHOLDER_RE = /^demo[-_][A-Za-z0-9_-]{2,60}$/

/** Turn a placeholder into a masked display value. The raw input is never stored. */
function maskPlaceholder(providerId: string) {
  const buf = new Uint8Array(2)
  crypto.getRandomValues(buf)
  const tail = [...buf].map((b) => b.toString(16).padStart(2, "0")).join("")
  return `${PREFIX[providerId] ?? "key-"}…demo-${tail}`
}

const statusTone = { active: "success", disabled: "neutral", invalid: "danger" } as const

export default function ByokPage() {
  const { byok, audit, org } = useAppState()
  const [adding, setAdding] = React.useState(false)
  const [editing, setEditing] = React.useState<ByokCredential | null>(null)
  const [removing, setRemoving] = React.useState<ByokCredential | null>(null)
  const [testing, setTesting] = React.useState<string | null>(null)

  const items = byok.items
  const active = items.filter((c) => c.status === "active").length
  const invalid = items.filter((c) => c.status === "invalid").length
  const covered = new Set(items.filter((c) => c.status === "active").map((c) => c.providerId))
  const managed = providers.filter((p) => !covered.has(p.id))

  const toggle = (c: ByokCredential, on: boolean) => {
    byok.update(c.id, { status: on ? "active" : "disabled", updated: new Date().toISOString(), updatedBy: "Ava Mitchell" })
    audit({ action: on ? "BYOK credential enabled" : "BYOK credential disabled", resource: c.label, description: `${providerById(c.providerId).name} · ${c.masked}`, category: "security" })
    toast(on ? "Credential enabled" : "Credential disabled", { description: on ? `${providerById(c.providerId).name} traffic will use your key (simulated).` : "Traffic falls back to Peafox-managed keys." })
  }

  const test = (c: ByokCredential) => {
    setTesting(c.id)
    setTimeout(() => {
      setTesting(null)
      const name = providerById(c.providerId).name
      if (c.status === "active") toast.success("Simulated check passed", { description: `${name} accepted ${c.masked}. No request was actually sent.` })
      else if (c.status === "disabled") toast("Credential is disabled", { description: "Enable it to run a simulated check." })
      else toast.error("Simulated check failed", { description: `${name} rejected ${c.masked} (demo). Replace the credential to fix it.` })
    }, 800)
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="BYOK Configuration"
        description="Bring your own provider credentials so traffic is billed to your provider account. This demo stores nothing — credentials are placeholders and can’t authenticate anywhere."
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href="/settings"><ArrowLeft /> General settings</Link>
            </Button>
            <Button onClick={() => setAdding(true)}><Plus /> Add credential</Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Credentials" value={items.length} hint={`${org.name}`} icon={KeySquare} />
        <StatCard label="Active" value={active} hint="Routing through your keys" icon={CircleCheck} tone="success" />
        <StatCard label="Needs attention" value={invalid} hint="Rejected by provider (simulated)" icon={CircleAlert} tone={invalid ? "danger" : "neutral"} />
        <StatCard label="Peafox-managed" value={managed.length} hint="Providers without an active BYOK key" icon={ShieldCheck} tone="gold" />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <SectionCard className="xl:col-span-2" title="Provider credentials" icon={KeySquare} tone="navy" description="Masked placeholders only. Raw values are never kept in memory.">
          {items.length === 0 ? (
            <EmptyState icon={KeySquare} title="No credentials yet" description="All traffic uses Peafox-managed provider keys." action={<Button size="sm" onClick={() => setAdding(true)}><Plus /> Add credential</Button>} />
          ) : (
            <DataTable minWidth={820}>
              <thead>
                <tr>
                  <Th>Provider</Th>
                  <Th>Label</Th>
                  <Th>Credential</Th>
                  <Th>Organization</Th>
                  <Th>Status</Th>
                  <Th>Last updated</Th>
                  <Th align="right"><span className="sr-only">Actions</span></Th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => {
                  const p = providerById(c.providerId)
                  return (
                    <Tr key={c.id}>
                      <Td>
                        <div className="flex items-center gap-2.5">
                          <ProviderAvatar providerId={c.providerId} size="sm" />
                          <span className="font-medium">{p.name}</span>
                        </div>
                      </Td>
                      <Td>{c.label}</Td>
                      <Td className="font-mono text-[12px] text-muted-foreground">{c.masked}</Td>
                      <Td className="text-muted-foreground">{orgs.find((o) => o.id === c.orgId)?.name ?? c.orgId}</Td>
                      <Td>
                        <div className="flex items-center gap-2">
                          <Switch checked={c.status !== "disabled"} onCheckedChange={(v) => toggle(c, v)} aria-label={`${c.status === "disabled" ? "Enable" : "Disable"} ${c.label}`} />
                          <StatusBadge tone={statusTone[c.status]}>{c.status === "invalid" ? "Invalid" : c.status === "active" ? "Active" : "Disabled"}</StatusBadge>
                        </div>
                      </Td>
                      <Td className="whitespace-nowrap text-muted-foreground">
                        {dateFmt(c.updated)}
                        <span className="block text-xs">by {c.updatedBy}</span>
                      </Td>
                      <Td align="right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${c.label}`}>
                              {testing === c.id ? <Loader2 className="animate-spin" /> : <MoreHorizontal />}
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onSelect={() => test(c)}><PlugZap /> Test connection</DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => setEditing(c)}><Pencil /> Edit</DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem variant="destructive" onSelect={() => setRemoving(c)}><Trash2 /> Remove</DropdownMenuItem>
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
          <SectionCard title="BYOK vs Peafox-managed" icon={ShieldCheck} tone="gold">
            <dl className="space-y-4 text-sm">
              <div>
                <dt className="font-medium">Your key (BYOK)</dt>
                <dd className="text-muted-foreground">Requests go to the provider on your own account and contract. Peafox still applies routing, budgets, guardrails and logging; provider spend is billed to you directly.</dd>
              </div>
              <div>
                <dt className="font-medium">Peafox-managed</dt>
                <dd className="text-muted-foreground">Peafox holds the provider relationship and bills token usage from your wallet with the published markup.</dd>
              </div>
              <div>
                <dt className="font-medium">Fallback</dt>
                <dd className="text-muted-foreground">If a BYOK key is disabled or rejected, traffic falls back to Peafox-managed keys.</dd>
              </div>
            </dl>
            {managed.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {managed.map((p) => (
                  <span key={p.id} className="inline-flex items-center gap-1.5 rounded-full bg-surface py-0.5 pr-2 pl-0.5 text-xs">
                    <ProviderAvatar providerId={p.id} size="sm" className="size-5 text-[9px]" /> {p.name}
                  </span>
                ))}
              </div>
            )}
          </SectionCard>
          <div className="flex items-start gap-3 rounded-2xl border border-warning/30 bg-warning-soft p-4 text-[13px] text-warning">
            <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <p>Never paste real provider secrets into this demo. The form only accepts placeholder values beginning with <code className="font-mono">demo-</code>.</p>
          </div>
        </div>
      </div>

      <CredentialDialog
        open={adding}
        onOpenChange={setAdding}
        onSave={(c) => {
          byok.add(c)
          audit({ action: "BYOK credential added", resource: c.label, description: `${providerById(c.providerId).name} · ${c.masked}`, category: "security" })
          toast.success("Credential added", { description: `${c.masked} — stored as a masked placeholder (demo).` })
        }}
        orgId={org.id}
      />
      <CredentialDialog
        open={!!editing}
        onOpenChange={(o) => !o && setEditing(null)}
        initial={editing ?? undefined}
        orgId={org.id}
        onSave={(c) => {
          byok.update(c.id, c)
          audit({ action: "BYOK credential updated", resource: c.label, description: `${providerById(c.providerId).name} · status ${c.status}`, category: "security" })
          toast.success("Credential updated")
        }}
      />

      <AlertDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {removing?.label}?</AlertDialogTitle>
            <AlertDialogDescription>
              {removing && providerById(removing.providerId).name} traffic will fall back to Peafox-managed keys. This can’t be undone in the demo session.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => {
                if (!removing) return
                byok.remove(removing.id)
                audit({ action: "BYOK credential removed", resource: removing.label, description: `${providerById(removing.providerId).name} · ${removing.masked}`, category: "security" })
                toast("Credential removed", { description: removing.label })
                setRemoving(null)
              }}
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function CredentialDialog({ open, onOpenChange, initial, onSave, orgId }: { open: boolean; onOpenChange: (o: boolean) => void; initial?: ByokCredential; onSave: (c: ByokCredential) => void; orgId: string }) {
  const [providerId, setProviderId] = React.useState(initial?.providerId ?? "openai")
  const [label, setLabel] = React.useState(initial?.label ?? "")
  const [status, setStatus] = React.useState<ByokCredential["status"]>(initial?.status ?? "active")
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const secretRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    if (open) {
      setProviderId(initial?.providerId ?? "openai")
      setLabel(initial?.label ?? "")
      setStatus(initial?.status ?? "active")
      setErrors({})
      if (secretRef.current) secretRef.current.value = ""
    }
  }, [open, initial])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const raw = secretRef.current?.value.trim() ?? ""
    // Clear the field immediately — the raw value is never put into React state.
    if (secretRef.current) secretRef.current.value = ""
    const er: Record<string, string> = {}
    if (label.trim().length < 3 || label.trim().length > 50) er.label = "Label must be 3–50 characters."
    if (!initial && !raw) er.secret = "Enter a placeholder such as demo-openai-key."
    if (raw && !PLACEHOLDER_RE.test(raw)) er.secret = "This demo only accepts placeholders that start with “demo-”. Don’t paste real secrets."
    setErrors(er)
    if (Object.keys(er).length) return
    const now = new Date().toISOString()
    const masked = raw ? maskPlaceholder(providerId) : initial!.masked
    onSave({
      id: initial?.id ?? `byok_${Date.now()}`,
      providerId,
      label: label.trim(),
      masked,
      orgId: initial?.orgId ?? orgId,
      // a newly supplied placeholder clears an "invalid" state
      status: raw && status === "invalid" ? "active" : status,
      updated: now,
      updatedBy: "Ava Mitchell",
    })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <form onSubmit={submit} noValidate className="space-y-5">
          <DialogHeader>
            <DialogTitle>{initial ? "Edit credential" : "Add provider credential"}</DialogTitle>
            <DialogDescription>Simulated — nothing is sent to a provider or stored outside this browser tab.</DialogDescription>
          </DialogHeader>

          <div className="flex items-start gap-2 rounded-xl border border-warning/30 bg-warning-soft p-3 text-[13px] text-warning" role="note">
            <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              <strong>Do not paste real secrets</strong> — this demo stores nothing; any value is replaced by a masked placeholder.
            </span>
          </div>

          <div className="space-y-2">
            <Label htmlFor="byok-provider" className="text-[13px] font-medium">Provider</Label>
            <Select value={providerId} onValueChange={setProviderId} disabled={!!initial}>
              <SelectTrigger id="byok-provider" className="h-11 w-full rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>
                {providers.map((p) => (
                  <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <FormField id="byok-label" label="Credential label" placeholder="e.g. OpenAI production" value={label} onChange={(e) => { setLabel(e.target.value); setErrors((x) => ({ ...x, label: "" })) }} error={errors.label} />

          <div className="space-y-2">
            <Label htmlFor="byok-secret" className="text-[13px] font-medium">{initial ? "Replace credential (optional)" : "Credential"}</Label>
            <Input
              id="byok-secret"
              ref={secretRef}
              type="password"
              autoComplete="off"
              spellCheck={false}
              placeholder="demo-placeholder-only"
              aria-invalid={!!errors.secret}
              aria-describedby="byok-secret-help"
              className="h-11 rounded-xl font-mono"
              onChange={() => errors.secret && setErrors((x) => ({ ...x, secret: "" }))}
            />
            <p id="byok-secret-help" role={errors.secret ? "alert" : undefined} className={`text-[13px] ${errors.secret ? "text-danger" : "text-muted-foreground"}`}>
              {errors.secret || (initial ? `Current: ${initial.masked}. Leave blank to keep it.` : "Use a placeholder beginning with demo-, for example demo-openai-key.")}
            </p>
          </div>

          {initial && (
            <div className="space-y-2">
              <Label htmlFor="byok-status" className="text-[13px] font-medium">Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as ByokCredential["status"])}>
                <SelectTrigger id="byok-status" className="h-11 w-full rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="disabled">Disabled</SelectItem>
                  {initial.status === "invalid" && <SelectItem value="invalid">Invalid (needs replacement)</SelectItem>}
                </SelectContent>
              </Select>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">{initial ? "Save changes" : "Add credential"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
