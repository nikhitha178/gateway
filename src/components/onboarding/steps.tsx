"use client"

import * as React from "react"
import {
  BarChart3,
  Check,
  CircleCheckBig,
  KeyRound,
  Layers,
  Lock,
  Mail,
  PartyPopper,
  Route,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Wallet,
  X,
  Zap,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { LogoMark } from "@/components/brand/logo"
import { ProviderAvatar } from "@/components/shared/provider-avatar"
import { CopyButton } from "@/components/shared/copy-button"
import { ThemeSegmented } from "@/components/shared/theme-toggle"
import { AreaTrend } from "@/components/charts/charts"
import { categories, models, providerById, providers } from "@/lib/mock-data"
import { usageDaily } from "@/lib/analytics"
import { compact, tokens, usd } from "@/lib/format"
import { cn } from "@/lib/utils"

export interface OnboardingData {
  selectedModels: string[]
  topUp: number
  invites: string[]
  keyCreated: boolean
}

function StepHeading({ eyebrow, title, body }: { eyebrow: string; title: React.ReactNode; body: React.ReactNode }) {
  return (
    <div className="space-y-4">
      <p className="text-sm font-semibold text-warning">{eyebrow}</p>
      <h1 className="text-4xl leading-[1.05] font-semibold tracking-[-0.035em] text-balance sm:text-5xl">{title}</h1>
      <p className="max-w-lg text-lg leading-relaxed text-muted-foreground text-balance">{body}</p>
    </div>
  )
}

function Panel({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("relative overflow-hidden rounded-[28px] border bg-surface/70 p-6 sm:p-8", className)}>{children}</div>
}

// ---------------- 1. Welcome ----------------
export function WelcomeStep({ orgName }: { orgName: string }) {
  return (
    <div className="grid items-center gap-10 lg:grid-cols-2">
      <StepHeading
        eyebrow="Welcome to Peafox"
        title={<>Your AI infrastructure, <span className="text-navy">beautifully simple.</span></>}
        body={<>We’ll walk you through the marketplace, API keys, usage and billing for <strong className="font-medium text-foreground">{orgName}</strong>. It takes about two minutes.</>}
      />
      <Panel className="grid min-h-[340px] place-items-center sm:aspect-[4/3]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,color-mix(in_srgb,var(--gold)_20%,transparent),transparent_60%)]" aria-hidden />
        <div className="relative grid place-items-center">
          <span className="absolute size-40 rounded-full border border-dashed border-separator" aria-hidden />
          <span className="absolute size-64 rounded-full border border-separator/60" aria-hidden />
          <div className="relative grid size-24 place-items-center rounded-[28px] border bg-elevated shadow-lift">
            <LogoMark className="size-14" />
          </div>
          {providers.slice(0, 5).map((p, i) => {
            const a = (i / 5) * Math.PI * 2 - Math.PI / 2
            return (
              <span key={p.id} className="absolute animate-float" style={{ transform: `translate(${Math.cos(a) * 128}px, ${Math.sin(a) * 128}px)`, animationDelay: `${-i}s` }} aria-hidden>
                <ProviderAvatar providerId={p.id} />
              </span>
            )
          })}
        </div>
      </Panel>
    </div>
  )
}

// ---------------- 2. Marketplace intro ----------------
export function MarketplaceStep() {
  const items = [
    { icon: Sparkles, title: `${models.length} curated models`, body: "Chat, reasoning, code, vision, embeddings and image generation." },
    { icon: Route, title: "Smart routing", body: "Fallbacks across providers keep you online when one degrades." },
    { icon: ShieldCheck, title: "Transparent pricing", body: "See input and output token rates before you send a single request." },
  ]
  return (
    <div className="grid items-center gap-10 lg:grid-cols-2">
      <div className="space-y-8">
        <StepHeading eyebrow="The AI marketplace" title="Every leading model, one catalogue." body="Peafox brings models from every major provider into a single, searchable marketplace." />
        <ul className="space-y-4">
          {items.map((it) => (
            <li key={it.title} className="flex gap-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-navy-soft text-navy">
                <it.icon className="size-[18px]" aria-hidden />
              </span>
              <div>
                <p className="font-medium">{it.title}</p>
                <p className="text-sm text-muted-foreground">{it.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <Panel>
        <div className="flex flex-wrap gap-2">
          {categories.map((c, i) => (
            <span key={c} className={cn("rounded-full border bg-elevated px-3 py-1 text-xs font-medium", i === 0 && "border-navy bg-navy-soft text-navy")}>
              {c}
            </span>
          ))}
        </div>
        <ul className="mt-6 space-y-2.5">
          {models.filter((m) => m.featured || m.popularity > 94).slice(0, 4).map((m) => (
            <li key={m.id} className="flex items-center gap-3 rounded-2xl border bg-elevated p-3 shadow-soft">
              <ProviderAvatar providerId={m.providerId} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{m.name}</p>
                <p className="text-xs text-muted-foreground">{providerById(m.providerId).name} · {tokens(m.contextWindow)} context</p>
              </div>
              <span className="text-right text-xs text-muted-foreground tabular">
                <span className="block font-medium text-foreground">{usd(m.inputPrice)}</span>per 1M in
              </span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  )
}

// ---------------- 3. Model selection ----------------
export function ModelsStep({ selected, onToggle }: { selected: string[]; onToggle: (id: string) => void }) {
  const choices = models.filter((m) => m.availability !== "unavailable").slice(0, 9)
  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <StepHeading eyebrow="Discover models & providers" title="Pick a few to start with." body="Choose the models your team plans to use. You can enable more from the marketplace any time." />
        <p className="shrink-0 text-sm text-muted-foreground" aria-live="polite">
          <span className="font-semibold text-foreground tabular">{selected.length}</span> selected
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {choices.map((m) => {
          const on = selected.includes(m.id)
          return (
            <button
              key={m.id}
              type="button"
              aria-pressed={on}
              onClick={() => onToggle(m.id)}
              className={cn(
                "group relative flex items-start gap-3 rounded-2xl border bg-card p-4 text-left shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-lift",
                on && "border-navy ring-1 ring-navy",
              )}
            >
              <ProviderAvatar providerId={m.providerId} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{m.name}</p>
                <p className="text-xs text-muted-foreground">{providerById(m.providerId).name} · {m.category}</p>
                <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{m.description}</p>
              </div>
              <span className={cn("grid size-5 shrink-0 place-items-center rounded-full border transition-colors", on && "border-transparent bg-navy text-primary-foreground dark:text-black")} aria-hidden>
                {on && <Check className="size-3" />}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ---------------- 4. API keys ----------------
const DEMO_KEY = "pfx_test_7Kq2mN8vXr4TbW9yLc3HdP6sJf1A"
export function ApiKeyStep({ created, onCreate }: { created: boolean; onCreate: () => void }) {
  const scopes = [
    { icon: Layers, label: "chat", desc: "Chat & completions" },
    { icon: Zap, label: "embeddings", desc: "Vectors for search" },
    { icon: Lock, label: "admin", desc: "Manage keys (off)" },
  ]
  return (
    <div className="grid items-center gap-10 lg:grid-cols-2">
      <StepHeading
        eyebrow="API key management"
        title="One key. Every model."
        body="Create scoped keys per environment, cap monthly spend and revoke instantly. Keys are only shown once — store them somewhere safe."
      />
      <Panel className="space-y-5">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-sm font-medium">
            <KeyRound className="size-4 text-navy" /> onboarding-test
          </span>
          <span className="rounded-full bg-info-soft px-2 py-0.5 text-xs font-medium text-info">Development</span>
        </div>
        {created ? (
          <div className="animate-fade-up space-y-2">
            <div className="flex items-center gap-2 rounded-xl border bg-elevated py-1.5 pr-1.5 pl-3">
              <code className="min-w-0 flex-1 truncate font-mono text-[13px]">{DEMO_KEY}</code>
              <CopyButton value={DEMO_KEY} label="API key copied" />
            </div>
            <p className="flex items-center gap-1.5 text-xs text-success">
              <CircleCheckBig className="size-3.5" /> Simulated key created — it isn’t valid anywhere.
            </p>
          </div>
        ) : (
          <Button type="button" onClick={onCreate} className="h-11 w-full rounded-xl">
            <KeyRound /> Generate a demo key
          </Button>
        )}
        <div>
          <p className="mb-2 text-xs font-medium text-muted-foreground">Scopes</p>
          <ul className="grid gap-2 sm:grid-cols-3">
            {scopes.map((s, i) => (
              <li key={s.label} className={cn("rounded-xl border bg-elevated p-3", i === 2 && "opacity-60")}>
                <s.icon className="size-4 text-navy" aria-hidden />
                <p className="mt-2 font-mono text-xs font-medium">{s.label}</p>
                <p className="text-[11px] text-muted-foreground">{s.desc}</p>
              </li>
            ))}
          </ul>
        </div>
      </Panel>
    </div>
  )
}

// ---------------- 5. Usage & billing ----------------
const amounts = [50, 100, 250, 500]
export function UsageStep({ topUp, onTopUp }: { topUp: number; onTopUp: (n: number) => void }) {
  const totalReq = usageDaily.reduce((a, d) => a + d.requests, 0)
  const totalCost = usageDaily.reduce((a, d) => a + d.cost, 0)
  return (
    <div className="grid items-start gap-10 lg:grid-cols-2">
      <div className="space-y-8">
        <StepHeading eyebrow="Usage & billing" title="Know exactly where every token goes." body="Live analytics break down requests, tokens and cost by model, key and provider. Usage is paid from a prepaid wallet." />
        <div className="space-y-3">
          <p className="text-sm font-medium">Choose a starting top-up <span className="font-normal text-muted-foreground">(simulated)</span></p>
          <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Starting top-up amount">
            {amounts.map((a) => (
              <button
                key={a}
                type="button"
                role="radio"
                aria-checked={topUp === a}
                onClick={() => onTopUp(a)}
                className={cn("rounded-xl border py-3 text-sm font-semibold tabular transition-colors hover:bg-surface", topUp === a && "border-navy bg-navy-soft text-navy hover:bg-navy-soft")}
              >
                ${a}
              </button>
            ))}
          </div>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Wallet className="size-3.5" /> No payment is taken — this only sets up the demo wallet.
          </p>
        </div>
      </div>
      <Panel className="space-y-5 bg-card">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><BarChart3 className="size-3.5" /> Last 30 days · sample workspace</p>
            <p className="mt-1 text-3xl font-semibold tracking-tight tabular">{compact(totalReq)}<span className="ml-1 text-base font-normal text-muted-foreground">requests</span></p>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Spend</p>
            <p className="text-lg font-semibold tabular">{usd(totalCost, 0)}</p>
          </div>
        </div>
        <AreaTrend data={usageDaily} xKey="date" series={[{ key: "requests", label: "Requests" }]} height={200} format={compact} label="Sample requests over the last 30 days" />
      </Panel>
    </div>
  )
}

// ---------------- 6. Organization ----------------
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
export function OrganizationStep({ orgName, invites, onInvitesChange }: { orgName: string; invites: string[]; onInvitesChange: (v: string[]) => void }) {
  const [email, setEmail] = React.useState("")
  const [error, setError] = React.useState("")
  const add = (e: React.FormEvent) => {
    e.preventDefault()
    const v = email.trim().toLowerCase()
    if (!EMAIL_RE.test(v)) return setError("Enter a valid email address.")
    if (invites.includes(v)) return setError("That person is already on the list.")
    if (invites.length >= 8) return setError("You can invite up to 8 people here.")
    onInvitesChange([...invites, v])
    setEmail("")
    setError("")
  }
  return (
    <div className="grid items-start gap-10 lg:grid-cols-2">
      <StepHeading eyebrow="Organization setup" title={<>Make <span className="text-navy">{orgName}</span> feel like home.</>} body="Invite teammates and choose how Peafox looks for you. Everything can be changed later in Settings." />
      <div className="space-y-4">
        <Panel className="space-y-4 bg-card">
          <div>
            <p className="flex items-center gap-2 font-medium"><UserPlus className="size-4 text-navy" /> Invite teammates</p>
            <p className="mt-1 text-sm text-muted-foreground">They’ll join as Developers. Invitations are simulated.</p>
          </div>
          <form onSubmit={add} noValidate className="flex gap-2">
            <div className="relative flex-1">
              <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input
                aria-label="Teammate email"
                aria-invalid={!!error}
                aria-describedby={error ? "invite-error" : undefined}
                type="email"
                placeholder="teammate@company.com"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setError("") }}
                className="h-11 rounded-xl pl-9"
              />
            </div>
            <Button type="submit" variant="secondary" className="h-11 rounded-xl">Add</Button>
          </form>
          {error && <p id="invite-error" role="alert" className="text-[13px] text-danger">{error}</p>}
          {invites.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {invites.map((i) => (
                <li key={i} className="inline-flex items-center gap-1.5 rounded-full bg-surface py-1 pr-1 pl-3 text-sm">
                  {i}
                  <button type="button" onClick={() => onInvitesChange(invites.filter((x) => x !== i))} aria-label={`Remove ${i}`} className="grid size-5 place-items-center rounded-full hover:bg-accent">
                    <X className="size-3" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel className="space-y-3 bg-card">
          <p className="font-medium">Appearance</p>
          <ThemeSegmented className="flex w-full [&>button]:flex-1 [&>button]:justify-center" />
        </Panel>
      </div>
    </div>
  )
}

// ---------------- 7. Complete ----------------
export function CompleteStep({ orgName, data }: { orgName: string; data: OnboardingData }) {
  const rows = [
    { label: "Organization", value: orgName },
    { label: "Models selected", value: data.selectedModels.length ? data.selectedModels.map((id) => models.find((m) => m.id === id)?.name).join(", ") : "None yet" },
    { label: "Demo API key", value: data.keyCreated ? "Created" : "Skipped" },
    { label: "Starting top-up", value: usd(data.topUp, 0) + " (simulated)" },
    { label: "Invitations", value: data.invites.length ? `${data.invites.length} teammate${data.invites.length > 1 ? "s" : ""}` : "None" },
  ]
  return (
    <div className="mx-auto max-w-2xl text-center">
      <div className="relative mx-auto grid size-20 place-items-center">
        <span className="absolute inset-0 animate-pulse-ring rounded-full bg-success/30" aria-hidden />
        <span className="relative grid size-20 place-items-center rounded-full bg-success-soft text-success">
          <PartyPopper className="size-9" aria-hidden />
        </span>
      </div>
      <h1 className="mt-8 text-4xl font-semibold tracking-[-0.035em] text-balance sm:text-5xl">You’re all set.</h1>
      <p className="mx-auto mt-4 max-w-md text-lg text-muted-foreground text-balance">Your Peafox workspace is ready. Here’s a summary of what you configured.</p>
      <dl className="mt-10 divide-y rounded-3xl border bg-card text-left shadow-soft">
        {rows.map((r) => (
          <div key={r.label} className="flex flex-col gap-1 px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
            <dt className="text-sm text-muted-foreground">{r.label}</dt>
            <dd className="text-sm font-medium sm:text-right">{r.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
