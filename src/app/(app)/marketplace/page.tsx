"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowUpDown, Boxes, Check, CircleCheck, Filter, GitCompareArrows, Layers, LayoutGrid, List, RefreshCw, SearchX, Server, Sparkles, TriangleAlert, Wrench, X } from "lucide-react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { PageHeader } from "@/components/shared/page-header"
import { ICON_STROKE, IconTile, ToneIcon } from "@/components/shared/icon-tile"
import { categoryIcons } from "@/components/shared/category-icons"
import { SearchInput } from "@/components/shared/search-input"
import { ModelCard } from "@/components/shared/model-card"
import { EmptyState } from "@/components/shared/empty-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { ProviderAvatar } from "@/components/shared/provider-avatar"
import { DataTable, Td, Th, Tr } from "@/components/shared/data-table"
import { ProviderCard } from "@/components/marketplace/provider-card"
import { CompareTable } from "@/components/marketplace/compare-table"
import { models, providerById, providers, type Availability, type Category, type Model } from "@/lib/mock-data"
import { tokens, usd } from "@/lib/format"
import { cn } from "@/lib/utils"
import { useAppState } from "@/providers/app-state"

type SortKey = "popular" | "price" | "context" | "newest" | "latency"
const sorters: Record<SortKey, (a: Model, b: Model) => number> = {
  popular: (a, b) => b.popularity - a.popularity,
  price: (a, b) => a.inputPrice + a.outputPrice - (b.inputPrice + b.outputPrice),
  context: (a, b) => b.contextWindow - a.contextWindow,
  newest: (a, b) => b.released.localeCompare(a.released),
  latency: (a, b) => a.latency - b.latency,
}
const availabilityOptions: { value: Availability | "all"; label: string }[] = [
  { value: "all", label: "Any availability" },
  { value: "available", label: "Available" },
  { value: "limited", label: "Limited" },
  { value: "preview", label: "Preview" },
  { value: "unavailable", label: "Unavailable" },
]
const MAX_COMPARE = 4

/** Model types shown as pills. "Multimodal" = a chat/reasoning model that also takes vision or audio input. */
type TypeFilter = Category | "All" | "Multimodal"
const isMultimodal = (m: Model) => (m.categories.includes("Vision") || m.categories.includes("Audio")) && (m.categories.includes("Chat") || m.categories.includes("Reasoning"))
const typeFilters: TypeFilter[] = ["All", "Chat", "Reasoning", "Multimodal", "Code", "Vision", "Embeddings", "Image", "Audio"]
const matchesType = (m: Model, t: TypeFilter) => t === "All" || (t === "Multimodal" ? isMultimodal(m) : m.categories.includes(t))
const allCapabilities = [...new Set(models.flatMap((m) => m.capabilities))].sort((a, b) => a.localeCompare(b))

export default function MarketplacePage() {
  const [tab, setTab] = React.useState("models")
  const [query, setQuery] = React.useState("")
  const router = useRouter()
  const { deployments } = useAppState()
  const deployedIds = React.useMemo(() => new Set(deployments.items.filter((d) => d.status === "enabled").map((d) => d.modelId)), [deployments.items])
  const [category, setCategory] = React.useState<TypeFilter>("All")
  const [capFilter, setCapFilter] = React.useState<string[]>([])
  const [deployedOnly, setDeployedOnly] = React.useState(false)
  const [providerFilter, setProviderFilter] = React.useState<string[]>([])
  const [availability, setAvailability] = React.useState<Availability | "all">("all")
  const [sort, setSort] = React.useState<SortKey>("popular")
  const [view, setView] = React.useState<"grid" | "list">("grid")
  const [compare, setCompare] = React.useState<string[]>([])
  const [compareOpen, setCompareOpen] = React.useState(false)

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    return models
      .filter((m) => matchesType(m, category))
      .filter((m) => capFilter.every((c) => m.capabilities.includes(c)))
      .filter((m) => !deployedOnly || deployedIds.has(m.id))
      .filter((m) => providerFilter.length === 0 || providerFilter.includes(m.providerId))
      .filter((m) => availability === "all" || m.availability === availability)
      .filter((m) => !q || [m.name, m.description, providerById(m.providerId).name, ...m.capabilities].join(" ").toLowerCase().includes(q))
      .sort(sorters[sort])
  }, [query, category, providerFilter, availability, sort, capFilter, deployedOnly, deployedIds])

  const activeFilters = (query ? 1 : 0) + (category !== "All" ? 1 : 0) + providerFilter.length + (availability !== "all" ? 1 : 0) + capFilter.length + (deployedOnly ? 1 : 0)
  const clearFilters = () => {
    setQuery("")
    setCategory("All")
    setProviderFilter([])
    setAvailability("all")
    setCapFilter([])
    setDeployedOnly(false)
  }

  const toggleCompare = (id: string) => {
    setCompare((c) => {
      if (c.includes(id)) return c.filter((x) => x !== id)
      if (c.length >= MAX_COMPARE) {
        toast.warning(`You can compare up to ${MAX_COMPARE} models`)
        return c
      }
      return [...c, id]
    })
  }
  const compareModels = compare.map((id) => models.find((m) => m.id === id)!).filter(Boolean)

  const compareToggle = (m: Model) => {
    const on = compare.includes(m.id)
    return (
      <Button variant={on ? "secondary" : "outline"} size="sm" className="w-full" aria-pressed={on} onClick={() => toggleCompare(m.id)}>
        {on ? <Check /> : <GitCompareArrows />} {on ? "Added to compare" : "Compare"}
      </Button>
    )
  }

  const counts = typeFilters.reduce<Record<string, number>>((acc, c) => ({ ...acc, [c]: models.filter((m) => matchesType(m, c)).length }), {})
  const typeIcon = (t: TypeFilter) => (t === "Multimodal" ? Layers : categoryIcons[t])

  if (models.length === 0) {
    return (
      <div className="space-y-8">
        <PageHeader title="AI Marketplace" />
        <EmptyState
          icon={TriangleAlert}
          tone="danger"
          title="The model catalogue couldn’t be loaded"
          description="No models are available right now. Try again in a moment."
          action={
            <Button variant="outline" onClick={() => router.refresh()}>
              <RefreshCw /> Try again
            </Button>
          }
        />
      </div>
    )
  }

  return (
    <div className="space-y-8 pb-20">
      <PageHeader title="AI Marketplace" />

      {/* AI discovery band — gold marks the marketplace in the icon system */}
      <section aria-label="Marketplace summary" className="relative overflow-hidden rounded-3xl border bg-card p-6 shadow-soft sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,var(--gold)_22%,transparent),transparent_70%)]" />
        <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 hidden w-1/2 bg-grid [mask-image:linear-gradient(to_left,black,transparent)] opacity-60 md:block" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <IconTile icon={Sparkles} tone="solid" size="lg" />
            <div className="min-w-0 space-y-1">
              <p className="text-lg font-semibold tracking-tight text-balance">Discover, compare and deploy models from every major provider.</p>
              <p className="text-sm text-muted-foreground">One API, one bill — transparent token pricing and availability at a glance.</p>
            </div>
          </div>
          <dl className="grid grid-cols-3 gap-3 sm:gap-4 lg:w-auto lg:shrink-0">
            {[
              { label: "Models", value: models.length, icon: Boxes, tone: "gold" as const },
              { label: "Providers", value: providers.length, icon: Server, tone: "navy" as const },
              { label: "Deployed", value: models.filter((m) => deployedIds.has(m.id)).length, icon: CircleCheck, tone: "success" as const },
            ].map((s) => (
              <div key={s.label} className="min-w-0 rounded-2xl border bg-background/70 px-3 py-3 backdrop-blur sm:px-4 lg:min-w-28">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <ToneIcon icon={s.icon} tone={s.tone} className="size-3.5" /> {s.label}
                </dt>
                <dd className="mt-1 text-2xl font-semibold tracking-tight tabular">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <Tabs value={tab} onValueChange={setTab} className="gap-6">
        <TabsList aria-label="Marketplace sections">
          <TabsTrigger value="models">Models</TabsTrigger>
          <TabsTrigger value="providers">Providers</TabsTrigger>
        </TabsList>

        <TabsContent value="models" className="space-y-6">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <SearchInput value={query} onChange={setQuery} placeholder="Search models, providers, capabilities…" label="Search models" className="lg:w-80" />
            <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Filter /> Providers{providerFilter.length > 0 && <span className="rounded-full bg-navy-soft px-1.5 text-xs text-navy">{providerFilter.length}</span>}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuLabel>Filter by provider</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {providers.map((p) => (
                    <DropdownMenuCheckboxItem
                      key={p.id}
                      checked={providerFilter.includes(p.id)}
                      onSelect={(e) => e.preventDefault()}
                      onCheckedChange={(v) => setProviderFilter((f) => (v ? [...f, p.id] : f.filter((x) => x !== p.id)))}
                    >
                      {p.name}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Wrench /> Capabilities{capFilter.length > 0 && <span className="rounded-full bg-navy-soft px-1.5 text-xs text-navy">{capFilter.length}</span>}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="max-h-80 w-56 overflow-y-auto">
                  <DropdownMenuLabel>Must support all of</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {allCapabilities.map((c) => (
                    <DropdownMenuCheckboxItem
                      key={c}
                      checked={capFilter.includes(c)}
                      onSelect={(e) => e.preventDefault()}
                      onCheckedChange={(v) => setCapFilter((f) => (v ? [...f, c] : f.filter((x) => x !== c)))}
                    >
                      {c}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <Button variant={deployedOnly ? "secondary" : "outline"} size="sm" aria-pressed={deployedOnly} onClick={() => setDeployedOnly((v) => !v)}>
                <Server className={cn(deployedOnly && "text-success")} /> Deployed only
              </Button>
              <Select value={availability} onValueChange={(v) => setAvailability(v as Availability | "all")}>
                <SelectTrigger size="sm" className="w-40" aria-label="Availability">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {availabilityOptions.map((o) => (
                    <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
                <SelectTrigger size="sm" className="w-44" aria-label="Sort models">
                  <ArrowUpDown className="size-3.5" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="popular">Most popular</SelectItem>
                  <SelectItem value="price">Price: low to high</SelectItem>
                  <SelectItem value="context">Largest context</SelectItem>
                  <SelectItem value="newest">Newest</SelectItem>
                  <SelectItem value="latency">Fastest</SelectItem>
                </SelectContent>
              </Select>
              <div role="radiogroup" aria-label="View" className="inline-flex rounded-lg bg-surface p-0.5">
                {([["grid", LayoutGrid], ["list", List]] as const).map(([v, Icon]) => (
                  <button
                    key={v}
                    type="button"
                    role="radio"
                    aria-checked={view === v}
                    aria-label={`${v} view`}
                    onClick={() => setView(v)}
                    className={cn("grid size-7 place-items-center rounded-md text-muted-foreground", view === v && "bg-elevated text-foreground shadow-soft")}
                  >
                    <Icon className="size-4" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="relative -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <div role="radiogroup" aria-label="Category" className="flex w-max gap-2 sm:w-auto sm:flex-wrap">
              {typeFilters.map((c) => {
                const active = category === c
                const CatIcon = typeIcon(c)
                return (
                  <button
                    key={c}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setCategory(c)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors",
                      active ? "border-transparent bg-primary text-primary-foreground shadow-soft" : "bg-background text-muted-foreground hover:border-gold/40 hover:bg-icon-gold-bg/60 hover:text-foreground",
                    )}
                  >
                    <CatIcon className={cn("size-3.5", active ? "text-gold dark:text-[#a97b22]" : "text-icon-gold")} strokeWidth={ICON_STROKE} aria-hidden />
                    {c}
                    <span className={cn("text-xs tabular", active ? "opacity-70" : "text-muted-foreground")}>{counts[c]}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span aria-live="polite">
              {`${filtered.length} ${filtered.length === 1 ? "model" : "models"}`}
            </span>
            {activeFilters > 0 && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <X /> Clear filters ({activeFilters})
              </Button>
            )}
          </div>

          {filtered.length === 0 ? (
            <EmptyState icon={SearchX} title="No models match your filters" description="Try a different search term or remove some filters." action={<Button variant="outline" onClick={clearFilters}>Clear filters</Button>} />
          ) : view === "grid" ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((m) => (
                <ModelCard key={m.id} model={m} deployed={deployedIds.has(m.id)} action={compareToggle(m)} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border bg-card p-6 pt-2 shadow-soft">
              <DataTable minWidth={900}>
                <thead>
                  <tr>
                    <Th>Model</Th>
                    <Th>Category</Th>
                    <Th align="right">Context</Th>
                    <Th align="right">Input / 1M</Th>
                    <Th align="right">Output / 1M</Th>
                    <Th>Availability</Th>
                    <Th>Gateway</Th>
                    <Th align="right"><span className="sr-only">Compare</span></Th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((m) => (
                    <Tr key={m.id}>
                      <Td>
                        <div className="flex items-center gap-3">
                          <ProviderAvatar providerId={m.providerId} size="sm" />
                          <div className="min-w-0">
                            <Link href={`/marketplace/${m.id}`} className="font-medium hover:underline">{m.name}</Link>
                            <p className="text-xs text-muted-foreground">{providerById(m.providerId).name}</p>
                          </div>
                        </div>
                      </Td>
                      <Td className="text-muted-foreground">{m.category}</Td>
                      <Td align="right">{tokens(m.contextWindow)}</Td>
                      <Td align="right">{usd(m.inputPrice)}</Td>
                      <Td align="right">{m.outputPrice ? usd(m.outputPrice) : "—"}</Td>
                      <Td><StatusBadge status={m.availability} /></Td>
                      <Td>{deployedIds.has(m.id) ? <Link href="/models" className="text-xs font-medium text-success hover:underline">Deployed</Link> : <span className="text-xs text-muted-foreground">—</span>}</Td>
                      <Td align="right">
                        <Button variant={compare.includes(m.id) ? "secondary" : "ghost"} size="sm" aria-pressed={compare.includes(m.id)} onClick={() => toggleCompare(m.id)}>
                          {compare.includes(m.id) ? <Check /> : <GitCompareArrows />} Compare
                        </Button>
                      </Td>
                    </Tr>
                  ))}
                </tbody>
              </DataTable>
            </div>
          )}
        </TabsContent>

        <TabsContent value="providers">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {providers.map((p) => (
              <ProviderCard
                key={p.id}
                provider={p}
                action={
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setProviderFilter([p.id])
                      setTab("models")
                    }}
                  >
                    Browse {p.name} models
                  </Button>
                }
              />
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {compare.length > 0 && (
        <div className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4 lg:left-64" role="region" aria-label="Compare tray">
          <div className="glass flex w-full max-w-2xl items-center gap-3 rounded-2xl border p-3 shadow-lift">
            <div className="relative flex min-w-0 flex-1 items-center gap-2 overflow-x-auto">
              {compareModels.map((m) => (
                <span key={m.id} className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-surface py-1 pr-1 pl-2.5 text-xs font-medium">
                  {m.name}
                  <button type="button" onClick={() => toggleCompare(m.id)} aria-label={`Remove ${m.name} from compare`} className="grid size-5 place-items-center rounded-full hover:bg-accent">
                    <X className="size-3" />
                  </button>
                </span>
              ))}
              {compare.length < 2 && <span className="text-xs whitespace-nowrap text-muted-foreground">Select one more to compare</span>}
            </div>
            <Button variant="ghost" size="sm" onClick={() => setCompare([])}>Clear</Button>
            <Button size="sm" disabled={compare.length < 2} onClick={() => setCompareOpen(true)}>
              <GitCompareArrows /> Compare {compare.length}
            </Button>
          </div>
        </div>
      )}

      <Dialog open={compareOpen} onOpenChange={setCompareOpen}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>Compare models</DialogTitle>
            <DialogDescription>Side-by-side specs and pricing for {compareModels.length} models.</DialogDescription>
          </DialogHeader>
          <CompareTable items={compareModels} />
        </DialogContent>
      </Dialog>
    </div>
  )
}
