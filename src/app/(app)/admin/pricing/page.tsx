"use client"

import * as React from "react"
import { Calculator, Pencil, Plus, RefreshCw, Trash2, Sparkles, BadgePercent, Globe } from "lucide-react"
import { toast } from "sonner"
import { AdminPageHeader } from "@/components/admin/admin-banner"
import { FilterSelect, marginTone } from "@/components/admin/admin-utils"
import { SectionCard } from "@/components/shared/section-card"
import { SearchInput } from "@/components/shared/search-input"
import { DataTable, Td, Th, Tr } from "@/components/shared/data-table"
import { ProviderAvatar } from "@/components/shared/provider-avatar"
import { StatusBadge } from "@/components/shared/status-badge"
import { EmptyState } from "@/components/shared/empty-state"
import { FormField } from "@/components/shared/form-field"
import { useSort, SortHeader } from "@/components/shared/sortable"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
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
import { exchangeRates as seedRates, markupRules as seedRules, models, orgs, providerById, providers, type MarkupRule } from "@/lib/mock-data"
import { useAppState } from "@/providers/app-state"
import { dateFmt, dateTimeFmt, num, pct, usd } from "@/lib/format"
import { cn } from "@/lib/utils"

type MarkupMap = Record<string, number>

const initialMarkups: MarkupMap = Object.fromEntries(models.map((m) => [m.id, +((m.inputPrice / m.baseInput - 1) * 100).toFixed(1)]))
const marginOf = (markup: number) => (markup / (100 + markup)) * 100
const priceWith = (base: number, markup: number) => base * (1 + markup / 100)

export default function PricingPage() {
  const { audit } = useAppState()
  const [saved, setSaved] = React.useState<MarkupMap>(initialMarkups)
  const [draft, setDraft] = React.useState<MarkupMap>(initialMarkups)
  const dirtyIds = Object.keys(draft).filter((id) => draft[id] !== saved[id])

  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Pricing & Markup"
        description="Configure provider costs, model-level markups and currency conversion. Changes apply to new requests only."
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Tabs defaultValue="models" className="min-w-0 gap-6">
          <div className="relative -mx-1 overflow-x-auto px-1">
            <TabsList>
              <TabsTrigger value="models">Model pricing</TabsTrigger>
              <TabsTrigger value="providers">Provider pricing</TabsTrigger>
              <TabsTrigger value="rules">Markup rules</TabsTrigger>
              <TabsTrigger value="fx">Exchange rates</TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value="models">
            <ModelPricing draft={draft} saved={saved} setDraft={setDraft} />
          </TabsContent>
          <TabsContent value="providers">
            <ProviderPricing draft={draft} setDraft={setDraft} />
          </TabsContent>
          <TabsContent value="rules">
            <MarkupRules />
          </TabsContent>
          <TabsContent value="fx">
            <ExchangeRates />
          </TabsContent>
        </Tabs>
        <PricePreview markups={draft} />
      </div>

      {dirtyIds.length > 0 && (
        <div role="status" className="sticky bottom-4 z-20 mx-auto flex max-w-2xl flex-col items-center gap-3 rounded-2xl border bg-elevated p-3 pl-5 shadow-lift sm:flex-row">
          <span className="flex-1 text-sm">
            <span className="font-medium">Unsaved changes</span>{" "}
            <span className="text-muted-foreground">— {dirtyIds.length} model{dirtyIds.length > 1 ? "s" : ""} with modified markup</span>
          </span>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              onClick={() => {
                setDraft(saved)
                toast("Changes discarded")
              }}
            >
              Discard
            </Button>
            <Button
              onClick={() => {
                setSaved(draft)
                toast.success("Pricing published", { description: `${dirtyIds.length} model price${dirtyIds.length > 1 ? "s" : ""} updated (demo).` })
                audit({ action: "Model pricing published", resource: `${dirtyIds.length} model${dirtyIds.length > 1 ? "s" : ""}`, description: `Markup changed for ${dirtyIds.join(", ")}.`, category: "pricing" })
              }}
            >
              Save changes
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

// ---------------- Model pricing ----------------
function ModelPricing({ draft, saved, setDraft }: { draft: MarkupMap; saved: MarkupMap; setDraft: React.Dispatch<React.SetStateAction<MarkupMap>> }) {
  const [q, setQ] = React.useState("")
  const [provider, setProvider] = React.useState("all")
  const [editing, setEditing] = React.useState<string | null>(null)

  const rows = React.useMemo(
    () =>
      models
        .filter((m) => (provider === "all" || m.providerId === provider) && m.name.toLowerCase().includes(q.toLowerCase()))
        .map((m) => ({ ...m, markup: draft[m.id], margin: marginOf(draft[m.id]), providerName: providerById(m.providerId).name })),
    [q, provider, draft],
  )
  const { sorted, headerProps } = useSort(rows, "name", "asc")
  const editModel = models.find((m) => m.id === editing)

  return (
    <SectionCard
      title="Model pricing" icon={Sparkles} tone="gold"
      description="Provider cost per 1M tokens and the customer price after markup."
      action={
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <SearchInput value={q} onChange={setQ} placeholder="Search models…" className="sm:w-56" />
          <FilterSelect value={provider} onChange={setProvider} label="Provider" options={[{ value: "all", label: "All providers" }, ...providers.map((p) => ({ value: p.id, label: p.name }))]} />
        </div>
      }
    >
      {sorted.length === 0 ? (
        <EmptyState title="No models match" description="Try a different search or provider filter." />
      ) : (
        <DataTable minWidth={860}>
          <thead>
            <tr>
              <Th><SortHeader label="Model" {...headerProps("name")} /></Th>
              <Th align="right">Base in / out</Th>
              <Th align="right"><SortHeader label="Markup" align="right" {...headerProps("markup")} /></Th>
              <Th align="right">Customer in / out</Th>
              <Th align="right"><SortHeader label="Margin" align="right" {...headerProps("margin")} /></Th>
              <Th align="right"><span className="sr-only">Actions</span></Th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((m) => {
              const changed = draft[m.id] !== saved[m.id]
              return (
                <Tr key={m.id}>
                  <Td>
                    <div className="flex items-center gap-3">
                      <ProviderAvatar providerId={m.providerId} size="sm" />
                      <div className="min-w-0">
                        <div className="font-medium">{m.name}</div>
                        <div className="text-xs text-muted-foreground">{m.providerName}</div>
                      </div>
                    </div>
                  </Td>
                  <Td align="right" className="text-muted-foreground">
                    {usd(m.baseInput)} / {m.baseOutput ? usd(m.baseOutput) : "—"}
                  </Td>
                  <Td align="right">
                    <span className={cn("rounded-md px-1.5 py-0.5 font-medium", changed && "bg-gold-soft text-warning")}>{m.markup > 0 ? "+" : ""}{pct(m.markup)}</span>
                  </Td>
                  <Td align="right" className="font-medium">
                    {usd(priceWith(m.baseInput, m.markup))} / {m.baseOutput ? usd(priceWith(m.baseOutput, m.markup)) : "—"}
                  </Td>
                  <Td align="right">
                    <StatusBadge tone={marginTone(m.margin)} dot={false}>{pct(m.margin)}</StatusBadge>
                  </Td>
                  <Td align="right">
                    <Button variant="ghost" size="icon-sm" onClick={() => setEditing(m.id)} aria-label={`Edit markup for ${m.name}`}>
                      <Pencil />
                    </Button>
                  </Td>
                </Tr>
              )
            })}
          </tbody>
        </DataTable>
      )}

      <Dialog open={!!editModel} onOpenChange={(o) => !o && setEditing(null)}>
        {editModel && (
          <EditMarkupDialog
            key={editModel.id}
            name={editModel.name}
            baseIn={editModel.baseInput}
            baseOut={editModel.baseOutput}
            initial={draft[editModel.id]}
            onSave={(v) => {
              setDraft((d) => ({ ...d, [editModel.id]: v }))
              setEditing(null)
            }}
            onCancel={() => setEditing(null)}
          />
        )}
      </Dialog>
    </SectionCard>
  )
}

function EditMarkupDialog({ name, baseIn, baseOut, initial, onSave, onCancel }: { name: string; baseIn: number; baseOut: number; initial: number; onSave: (v: number) => void; onCancel: () => void }) {
  const [value, setValue] = React.useState(String(initial))
  const n = Number(value)
  const error = value.trim() === "" || Number.isNaN(n) ? "Enter a number." : n < -50 || n > 200 ? "Markup must be between -50% and 200%." : ""
  const v = error ? initial : n
  return (
    <DialogContent className="sm:max-w-md">
      <form
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault()
          if (!error) onSave(+n.toFixed(1))
        }}
      >
        <DialogHeader>
          <DialogTitle>Edit markup — {name}</DialogTitle>
          <DialogDescription>Markup is applied on top of the provider’s base token cost.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <Slider value={[Math.max(-50, Math.min(60, v))]} min={-50} max={60} step={0.5} onValueChange={([x]) => setValue(String(x))} aria-label="Markup percent" />
          <FormField id="markup-input" label="Markup (%)" type="number" step="0.1" value={value} onChange={(e) => setValue(e.target.value)} error={error} />
          <dl className="grid grid-cols-3 gap-3 rounded-xl bg-surface p-4 text-sm">
            <div>
              <dt className="text-xs text-muted-foreground">Input / 1M</dt>
              <dd className="font-medium tabular">{usd(priceWith(baseIn, v))}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Output / 1M</dt>
              <dd className="font-medium tabular">{baseOut ? usd(priceWith(baseOut, v)) : "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Margin</dt>
              <dd className="font-medium tabular">{pct(marginOf(v))}</dd>
            </div>
          </dl>
        </div>
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
          <Button type="submit" disabled={!!error}>Apply</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}

// ---------------- Provider pricing ----------------
function ProviderPricing({ draft, setDraft }: { draft: MarkupMap; setDraft: React.Dispatch<React.SetStateAction<MarkupMap>> }) {
  const [defaults, setDefaults] = React.useState<Record<string, number>>(() =>
    Object.fromEntries(providers.map((p) => {
      const ms = models.filter((m) => m.providerId === p.id)
      return [p.id, ms.length ? +(ms.reduce((s, m) => s + draft[m.id], 0) / ms.length).toFixed(1) : 10]
    })),
  )
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {providers.map((p) => {
        const ms = models.filter((m) => m.providerId === p.id)
        const cost = ms.reduce((s, m) => s + m.baseInput, 0) / Math.max(1, ms.length)
        return (
          <section key={p.id} className="min-w-0 space-y-4 rounded-2xl border bg-card p-5 shadow-soft">
            <div className="flex items-center gap-3">
              <ProviderAvatar providerId={p.id} />
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold tracking-tight">{p.name}</h3>
                <p className="text-xs text-muted-foreground">{ms.length} models · avg base input {usd(cost)} / 1M</p>
              </div>
              <StatusBadge status={p.status} />
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <Label htmlFor={`slider-${p.id}`}>Default markup</Label>
                <span className="font-semibold tabular">{pct(defaults[p.id])}</span>
              </div>
              <Slider id={`slider-${p.id}`} value={[defaults[p.id]]} min={0} max={40} step={0.5} onValueChange={([v]) => setDefaults((d) => ({ ...d, [p.id]: v }))} aria-label={`${p.name} default markup`} />
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Effective margin {pct(marginOf(defaults[p.id]))}</span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setDraft((d) => ({ ...d, ...Object.fromEntries(ms.map((m) => [m.id, defaults[p.id]])) }))
                    toast(`Applied ${pct(defaults[p.id])} to ${ms.length} ${p.name} models`, { description: "Review and save in the unsaved changes bar." })
                  }}
                >
                  Apply to models
                </Button>
              </div>
            </div>
          </section>
        )
      })}
    </div>
  )
}

// ---------------- Markup rules ----------------
const scopeLabels: Record<MarkupRule["scope"], string> = { global: "Global", provider: "Provider", model: "Model", plan: "Plan" }
const targetsFor = (scope: MarkupRule["scope"]) =>
  scope === "global" ? ["All models"] : scope === "provider" ? providers.map((p) => p.name) : scope === "model" ? models.map((m) => m.name) : Array.from(new Set(orgs.map((o) => o.plan)))

function MarkupRules() {
  const { audit } = useAppState()
  const [rules, setRules] = React.useState<MarkupRule[]>(seedRules)
  const [adding, setAdding] = React.useState(false)
  const [deleting, setDeleting] = React.useState<MarkupRule | null>(null)

  return (
    <SectionCard
      title="Markup rules" icon={BadgePercent} tone="navy"
      description="Rules are evaluated from most specific (model) to least specific (global)."
      action={<Button size="sm" onClick={() => setAdding(true)}><Plus /> Add rule</Button>}
    >
      {rules.length === 0 ? (
        <EmptyState title="No markup rules" description="Without rules, provider base cost is passed through at 0% markup." action={<Button size="sm" onClick={() => setAdding(true)}>Add rule</Button>} />
      ) : (
        <DataTable minWidth={720}>
          <thead>
            <tr>
              <Th>Scope</Th>
              <Th>Target</Th>
              <Th align="right">Markup</Th>
              <Th align="right">Min margin</Th>
              <Th>Updated</Th>
              <Th align="center">Active</Th>
              <Th align="right"><span className="sr-only">Actions</span></Th>
            </tr>
          </thead>
          <tbody>
            {rules.map((r) => (
              <Tr key={r.id} className={cn(!r.active && "opacity-60")}>
                <Td><StatusBadge tone={r.scope === "global" ? "navy" : r.scope === "plan" ? "gold" : "neutral"} dot={false}>{scopeLabels[r.scope]}</StatusBadge></Td>
                <Td className="font-medium">{r.target}</Td>
                <Td align="right" className={cn("font-medium", r.markup < 0 && "text-danger")}>{r.markup > 0 ? "+" : ""}{pct(r.markup)}</Td>
                <Td align="right">{pct(r.minMargin)}</Td>
                <Td className="text-muted-foreground">{dateFmt(r.updated)}</Td>
                <Td align="center">
                  <Switch
                    checked={r.active}
                    aria-label={`Toggle rule for ${r.target}`}
                    onCheckedChange={(v) => {
                      setRules((rs) => rs.map((x) => (x.id === r.id ? { ...x, active: v } : x)))
                      toast(v ? "Rule activated" : "Rule paused", { description: `${scopeLabels[r.scope]} · ${r.target}` })
                    }}
                  />
                </Td>
                <Td align="right">
                  <Button variant="ghost" size="icon-sm" onClick={() => setDeleting(r)} aria-label={`Delete rule for ${r.target}`} className="text-muted-foreground hover:text-danger">
                    <Trash2 />
                  </Button>
                </Td>
              </Tr>
            ))}
          </tbody>
        </DataTable>
      )}

      <Dialog open={adding} onOpenChange={setAdding}>
        {adding && (
          <AddRuleDialog
            onCancel={() => setAdding(false)}
            onAdd={(rule) => {
              setRules((rs) => [rule, ...rs])
              setAdding(false)
              toast.success("Markup rule added", { description: `${scopeLabels[rule.scope]} · ${rule.target} · ${pct(rule.markup)}` })
              audit({ action: "Markup rule added", resource: rule.target, description: `${scopeLabels[rule.scope]} markup ${pct(rule.markup)}.`, category: "pricing" })
            }}
          />
        )}
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this markup rule?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting ? `${scopeLabels[deleting.scope]} rule for “${deleting.target}” will be removed. Prices fall back to the next matching rule.` : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-danger text-white hover:bg-danger/90"
              onClick={() => {
                if (deleting) setRules((rs) => rs.filter((x) => x.id !== deleting.id))
                toast("Rule deleted")
                setDeleting(null)
              }}
            >
              Delete rule
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SectionCard>
  )
}

function AddRuleDialog({ onAdd, onCancel }: { onAdd: (r: MarkupRule) => void; onCancel: () => void }) {
  const [scope, setScope] = React.useState<MarkupRule["scope"]>("provider")
  const [target, setTarget] = React.useState("")
  const [markup, setMarkup] = React.useState("10")
  const [minMargin, setMinMargin] = React.useState("6")
  const [submitted, setSubmitted] = React.useState(false)

  const mk = Number(markup)
  const mm = Number(minMargin)
  const errors = {
    target: !target ? "Choose a target." : "",
    markup: markup.trim() === "" || Number.isNaN(mk) ? "Enter a number." : mk < -50 || mk > 200 ? "Markup must be between -50% and 200%." : "",
    minMargin: minMargin.trim() === "" || Number.isNaN(mm) ? "Enter a number." : mm < 0 || mm > 90 ? "Minimum margin must be between 0% and 90%." : "",
  }
  const valid = !errors.target && !errors.markup && !errors.minMargin

  return (
    <DialogContent className="sm:max-w-md">
      <form
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault()
          setSubmitted(true)
          if (!valid) return
          onAdd({ id: `mr_${Date.now()}`, scope, target, markup: +mk.toFixed(2), minMargin: +mm.toFixed(2), active: true, updated: new Date().toISOString() })
        }}
      >
        <DialogHeader>
          <DialogTitle>Add markup rule</DialogTitle>
          <DialogDescription>Rules override broader rules for the same request.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="rule-scope" className="text-[13px]">Scope</Label>
            <Select
              value={scope}
              onValueChange={(v) => {
                setScope(v as MarkupRule["scope"])
                setTarget(v === "global" ? "All models" : "")
              }}
            >
              <SelectTrigger id="rule-scope" className="h-11 w-full rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>
                {(Object.keys(scopeLabels) as MarkupRule["scope"][]).map((s) => (
                  <SelectItem key={s} value={s}>{scopeLabels[s]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="rule-target" className="text-[13px]">Target</Label>
            <Select value={target} onValueChange={setTarget}>
              <SelectTrigger id="rule-target" aria-invalid={submitted && !!errors.target} className="h-11 w-full rounded-xl"><SelectValue placeholder="Select…" /></SelectTrigger>
              <SelectContent>
                {targetsFor(scope).map((t) => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {submitted && errors.target && <p role="alert" className="text-[13px] text-danger">{errors.target}</p>}
          </div>
          <FormField id="rule-markup" label="Markup (%)" type="number" step="0.1" value={markup} onChange={(e) => setMarkup(e.target.value)} error={submitted ? errors.markup : undefined} hint="Between -50 and 200" />
          <FormField id="rule-min" label="Minimum margin (%)" type="number" step="0.1" value={minMargin} onChange={(e) => setMinMargin(e.target.value)} error={submitted ? errors.minMargin : undefined} />
        </div>
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
          <Button type="submit">Add rule</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}

// ---------------- Exchange rates ----------------
type Rate = (typeof seedRates)[number] & { manual?: boolean }

function ExchangeRates() {
  const { audit } = useAppState()
  const [rates, setRates] = React.useState<Rate[]>(seedRates)
  const [refreshing, setRefreshing] = React.useState(false)
  const [overriding, setOverriding] = React.useState<Rate | null>(null)
  const [value, setValue] = React.useState("")

  const refresh = () => {
    setRefreshing(true)
    setTimeout(() => {
      setRates((rs) =>
        rs.map((r) => {
          if (r.manual) return r
          const change = +((Math.random() - 0.5) * 0.6).toFixed(2)
          return { ...r, rate: +(r.rate * (1 + change / 100)).toFixed(4), change, updated: new Date().toISOString() }
        }),
      )
      setRefreshing(false)
      toast.success("Exchange rates refreshed", { description: "Simulated market feed — manual overrides were kept." })
    }, 1200)
  }

  const n = Number(value)
  const error = value.trim() === "" || Number.isNaN(n) ? "Enter a rate." : n <= 0 ? "Rate must be greater than 0." : ""

  return (
    <SectionCard
      title="Exchange rates" icon={Globe} tone="navy"
      description={<>Base currency <span className="font-medium text-foreground">USD</span>. Rates convert customer prices on invoices and wallet top-ups.</>}
      action={
        <Button size="sm" variant="outline" onClick={refresh} disabled={refreshing}>
          <RefreshCw className={cn(refreshing && "animate-spin")} /> {refreshing ? "Refreshing…" : "Refresh rates"}
        </Button>
      }
    >
      <DataTable minWidth={600}>
        <thead>
          <tr>
            <Th>Currency</Th>
            <Th align="right">1 USD =</Th>
            <Th align="right">24h change</Th>
            <Th>Updated</Th>
            <Th align="right"><span className="sr-only">Actions</span></Th>
          </tr>
        </thead>
        <tbody aria-busy={refreshing}>
          {rates.map((r) => (
            <Tr key={r.code}>
              <Td>
                <div className="flex items-center gap-3">
                  <span className="grid h-7 w-10 place-items-center rounded-md bg-surface font-mono text-xs font-semibold">{r.code}</span>
                  <span>{r.name}</span>
                  {r.manual && <StatusBadge tone="gold" dot={false}>Manual</StatusBadge>}
                </div>
              </Td>
              <Td align="right" className={cn("font-medium", refreshing && "opacity-50")}>{r.rate.toFixed(4)}</Td>
              <Td align="right" className={cn(r.change > 0 ? "text-success" : r.change < 0 ? "text-danger" : "text-muted-foreground")}>
                {r.change > 0 ? "+" : ""}{r.change.toFixed(2)}%
              </Td>
              <Td className="text-muted-foreground">{dateTimeFmt(r.updated)} UTC</Td>
              <Td align="right">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setOverriding(r)
                    setValue(String(r.rate))
                  }}
                >
                  Override
                </Button>
              </Td>
            </Tr>
          ))}
        </tbody>
      </DataTable>

      <Dialog open={!!overriding} onOpenChange={(o) => !o && setOverriding(null)}>
        <DialogContent className="sm:max-w-sm">
          <form
            className="space-y-6"
            onSubmit={(e) => {
              e.preventDefault()
              if (error || !overriding) return
              setRates((rs) => rs.map((x) => (x.code === overriding.code ? { ...x, rate: +n.toFixed(4), change: 0, manual: true, updated: new Date().toISOString() } : x)))
              toast.success(`${overriding.code} rate overridden`, { description: `1 USD = ${n} ${overriding.code}` })
              audit({ action: "Exchange rate overridden", resource: `USD → ${overriding.code}`, description: `1 USD = ${n} ${overriding.code}`, category: "pricing" })
              setOverriding(null)
            }}
          >
            <DialogHeader>
              <DialogTitle>Override {overriding?.code} rate</DialogTitle>
              <DialogDescription>Manual rates are kept until removed and skip automatic refreshes.</DialogDescription>
            </DialogHeader>
            <FormField id="fx-rate" label={`1 USD = ? ${overriding?.code ?? ""}`} type="number" step="0.0001" value={value} onChange={(e) => setValue(e.target.value)} error={error} autoFocus />
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOverriding(null)}>Cancel</Button>
              <Button type="submit" disabled={!!error}>Save override</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </SectionCard>
  )
}

// ---------------- Price preview ----------------
function PricePreview({ markups }: { markups: MarkupMap }) {
  const [modelId, setModelId] = React.useState("claude-sonnet")
  const [tin, setTin] = React.useState("1000000")
  const [tout, setTout] = React.useState("250000")
  const [currency, setCurrency] = React.useState("USD")
  const m = models.find((x) => x.id === modelId)!
  const markup = markups[modelId]
  const inN = Math.max(0, Number(tin) || 0)
  const outN = Math.max(0, Number(tout) || 0)
  const cost = (inN * m.baseInput + outN * m.baseOutput) / 1e6
  const price = (inN * priceWith(m.baseInput, markup) + outN * priceWith(m.baseOutput, markup)) / 1e6
  const rate = currency === "USD" ? 1 : seedRates.find((r) => r.code === currency)?.rate ?? 1
  const converted = new Intl.NumberFormat("en-US", { style: "currency", currency }).format(price * rate)

  return (
    <aside className="h-fit min-w-0 space-y-5 rounded-2xl border bg-card p-6 shadow-soft xl:sticky xl:top-24">
      <div className="flex items-center gap-2">
        <span className="grid size-8 place-items-center rounded-lg bg-navy-soft text-navy"><Calculator className="size-4" /></span>
        <div>
          <h2 className="text-[15px] font-semibold tracking-tight">Price preview</h2>
          <p className="text-xs text-muted-foreground">Uses current (unsaved) markups</p>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="pp-model" className="text-[13px]">Model</Label>
        <Select value={modelId} onValueChange={setModelId}>
          <SelectTrigger id="pp-model" className="h-10 w-full rounded-xl"><SelectValue /></SelectTrigger>
          <SelectContent>
            {models.map((x) => (
              <SelectItem key={x.id} value={x.id}>{x.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="pp-in" className="text-[13px]">Input tokens</Label>
          <Input id="pp-in" type="number" min={0} value={tin} onChange={(e) => setTin(e.target.value)} className="h-10 rounded-xl" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="pp-out" className="text-[13px]">Output tokens</Label>
          <Input id="pp-out" type="number" min={0} value={tout} onChange={(e) => setTout(e.target.value)} className="h-10 rounded-xl" />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="pp-cur" className="text-[13px]">Currency</Label>
        <Select value={currency} onValueChange={setCurrency}>
          <SelectTrigger id="pp-cur" className="h-10 w-full rounded-xl"><SelectValue /></SelectTrigger>
          <SelectContent>
            {["USD", ...seedRates.map((r) => r.code)].map((c) => (
              <SelectItem key={c} value={c}>{c}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <dl className="divide-y rounded-xl bg-surface px-4 text-sm">
        <div className="flex justify-between py-2.5"><dt className="text-muted-foreground">Provider cost</dt><dd className="tabular">{usd(cost, 4)}</dd></div>
        <div className="flex justify-between py-2.5"><dt className="text-muted-foreground">Markup</dt><dd className="tabular">{markup > 0 ? "+" : ""}{pct(markup)} · {usd(price - cost, 4)}</dd></div>
        <div className="flex justify-between py-2.5"><dt className="text-muted-foreground">Customer price</dt><dd className="font-semibold tabular">{usd(price, 4)}</dd></div>
        <div className="flex justify-between py-2.5"><dt className="text-muted-foreground">Margin</dt><dd><StatusBadge tone={marginTone(marginOf(markup))} dot={false}>{pct(marginOf(markup))}</StatusBadge></dd></div>
      </dl>
      <div className="rounded-xl border p-4">
        <div className="text-xs text-muted-foreground">Billed to customer ({currency})</div>
        <div className="mt-1 text-2xl font-semibold tracking-tight tabular">{converted}</div>
        <div className="mt-1 text-xs text-muted-foreground">{num(inN)} in · {num(outN)} out{currency !== "USD" && ` · 1 USD = ${rate} ${currency}`}</div>
      </div>
    </aside>
  )
}
