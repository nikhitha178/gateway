"use client"

import * as React from "react"
import { currentUser, orgs as seedOrgs, type Org } from "@/lib/mock-data"
import {
  budgets as seedBudgets,
  byokCredentials as seedByok,
  deployments as seedDeployments,
  gatewayAudit as seedAudit,
  guardrails as seedGuardrails,
  members as seedMembers,
  providerConfigs as seedProviders,
  rateLimits as seedRateLimits,
  routingConfigs as seedRoutes,
  settledBalance,
  teams as seedTeams,
  transactions as seedTxns,
  virtualKeys as seedKeys,
  type Budget,
  type ByokCredential,
  type Deployment,
  type GatewayAuditEvent,
  type Guardrail,
  type Member,
  type ProviderConfig,
  type RateLimit,
  type RoutingConfig,
  type Team,
  type Transaction,
  type VirtualKey,
} from "@/lib/gateway-data"

/**
 * Client-only demo state shared across screens. It survives client-side navigation and
 * resets on a full reload. Nothing here talks to a server; every "save" is local.
 */

export interface Collection<T extends { id: string }> {
  items: T[]
  add: (item: T) => void
  update: (id: string, patch: Partial<T>) => void
  remove: (id: string) => void
  get: (id: string) => T | undefined
}

function useCollection<T extends { id: string }>(seed: T[]): Collection<T> {
  const [items, setItems] = React.useState<T[]>(seed)
  return React.useMemo(
    () => ({
      items,
      add: (item: T) => setItems((xs) => [item, ...xs]),
      update: (id: string, patch: Partial<T>) => setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...patch } : x))),
      remove: (id: string) => setItems((xs) => xs.filter((x) => x.id !== id)),
      get: (id: string) => items.find((x) => x.id === id),
    }),
    [items],
  )
}

export type AuditInput = Omit<GatewayAuditEvent, "id" | "time" | "actor" | "status"> & { status?: GatewayAuditEvent["status"]; actor?: string }

export type NewKeyInput = Pick<VirtualKey, "name" | "owner" | "teamId" | "models" | "permissions" | "budget" | "rpm" | "tpm" | "environment" | "expires">

interface AppState {
  // organization & wallet
  org: Org
  orgs: Org[]
  setOrgId: (id: string) => void
  updateOrg: (id: string, patch: Partial<Org>) => void
  createOrg: (name: string) => void
  balance: number
  transactions: Transaction[]
  topUp: (amount: number, method: string) => void

  // virtual keys
  keys: VirtualKey[]
  createKey: (input: NewKeyInput) => { key: VirtualKey; secret: string }
  updateKey: (id: string, patch: Partial<VirtualKey>) => void
  rotateKey: (id: string) => string
  revokeKey: (id: string) => void
  deleteKey: (id: string) => void
  /** @deprecated use updateKey */
  renameKey: (id: string, name: string) => void

  // gateway collections
  providers: Collection<ProviderConfig>
  teams: Collection<Team>
  members: Collection<Member>
  deployments: Collection<Deployment>
  routes: Collection<RoutingConfig>
  budgets: Collection<Budget>
  rateLimits: Collection<RateLimit>
  guardrails: Collection<Guardrail>
  byok: Collection<ByokCredential>

  // audit trail
  auditLog: GatewayAuditEvent[]
  audit: (e: AuditInput) => void

  isAdmin: boolean
  setIsAdmin: (v: boolean) => void
}

const Ctx = React.createContext<AppState | null>(null)

/** Random demo secret — generated client-side only, never valid anywhere. */
export function demoSecret(env: VirtualKey["environment"]) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789"
  const buf = new Uint32Array(40)
  crypto.getRandomValues(buf)
  let s = ""
  buf.forEach((v) => (s += chars[v % chars.length]))
  return `pfx_${env === "production" ? "live" : "test"}_${s}`
}

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [orgList, setOrgList] = React.useState<Org[]>(seedOrgs)
  const [orgId, setOrgId] = React.useState(seedOrgs[0].id)
  const [balance, setBalance] = React.useState(settledBalance)
  const [transactions, setTransactions] = React.useState<Transaction[]>(seedTxns)
  const [keys, setKeys] = React.useState<VirtualKey[]>(seedKeys)
  const [auditLog, setAuditLog] = React.useState<GatewayAuditEvent[]>(seedAudit)
  const [isAdmin, setIsAdmin] = React.useState(true)

  const providers = useCollection<ProviderConfig>(seedProviders)
  const teams = useCollection<Team>(seedTeams)
  const members = useCollection<Member>(seedMembers)
  const deployments = useCollection<Deployment>(seedDeployments)
  const routes = useCollection<RoutingConfig>(seedRoutes)
  const budgets = useCollection<Budget>(seedBudgets)
  const rateLimits = useCollection<RateLimit>(seedRateLimits)
  const guardrails = useCollection<Guardrail>(seedGuardrails)
  const byok = useCollection<ByokCredential>(seedByok)

  const org = orgList.find((o) => o.id === orgId) ?? orgList[0]

  const audit = React.useCallback((e: AuditInput) => {
    setAuditLog((log) => [{ id: `aud_${Date.now()}_${log.length}`, time: new Date().toISOString(), actor: e.actor ?? currentUser.name, status: e.status ?? "success", ...e }, ...log])
  }, [])

  const value: AppState = {
    org,
    orgs: orgList,
    setOrgId: (id) => {
      setOrgId(id)
      const next = orgList.find((o) => o.id === id)
      if (next) setBalance(next.balance)
    },
    updateOrg: (id, patch) => setOrgList((l) => l.map((o) => (o.id === id ? { ...o, ...patch } : o))),
    createOrg: (name) => {
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")
      const o: Org = { id: `org_${slug}_${Date.now()}`, name, slug, plan: "Starter", members: 1, balance: 0, monthlySpend: 0, status: "trial", country: "United States", created: new Date().toISOString(), owner: currentUser.name }
      setOrgList((l) => [...l, o])
      setOrgId(o.id)
      setBalance(0)
      audit({ action: "Organization created", resource: name, description: "Created from the setup flow.", category: "organization" })
    },
    balance,
    transactions,
    topUp: (amount, method) => {
      setBalance((b) => +(b + amount).toFixed(2))
      setTransactions((t) => [{ id: `txn_demo_${Date.now()}`, date: new Date().toISOString(), type: "top-up", description: "Wallet top-up (demo)", amount, status: "completed", method }, ...t])
      audit({ action: "Wallet top-up", resource: org.name, description: `$${amount.toFixed(2)} via ${method} (simulated).`, category: "billing" })
    },

    keys,
    createKey: (input) => {
      const secret = demoSecret(input.environment)
      const key: VirtualKey = { id: `key_${Date.now()}`, prefix: secret.slice(0, 13), orgId: org.id, created: new Date().toISOString(), lastUsed: null, status: "active", ...input }
      setKeys((k) => [key, ...k])
      audit({ action: "API key created", resource: input.name, description: `Models: ${input.models.length || "all"} · budget ${input.budget ? `$${input.budget}/mo` : "unlimited"}.`, category: "api-key" })
      return { key, secret }
    },
    updateKey: (id, patch) => {
      setKeys((k) => k.map((x) => (x.id === id ? { ...x, ...patch } : x)))
      const name = patch.name ?? keys.find((k) => k.id === id)?.name ?? id
      audit({ action: "API key updated", resource: name, description: `Changed ${Object.keys(patch).join(", ")}.`, category: "api-key" })
    },
    rotateKey: (id) => {
      const k = keys.find((x) => x.id === id)
      const secret = demoSecret(k?.environment ?? "production")
      setKeys((ks) => ks.map((x) => (x.id === id ? { ...x, prefix: secret.slice(0, 13) } : x)))
      audit({ action: "API key rotated", resource: k?.name ?? id, description: "New secret issued (demo).", category: "api-key" })
      return secret
    },
    revokeKey: (id) => {
      setKeys((k) => k.map((x) => (x.id === id ? { ...x, status: "revoked" } : x)))
      audit({ action: "API key revoked", resource: keys.find((k) => k.id === id)?.name ?? id, description: "Key can no longer be used.", category: "api-key" })
    },
    deleteKey: (id) => {
      const name = keys.find((k) => k.id === id)?.name ?? id
      setKeys((k) => k.filter((x) => x.id !== id))
      audit({ action: "API key deleted", resource: name, description: "Removed from the organization.", category: "api-key" })
    },
    renameKey: (id, name) => setKeys((k) => k.map((x) => (x.id === id ? { ...x, name } : x))),

    providers,
    teams,
    members,
    deployments,
    routes,
    budgets,
    rateLimits,
    guardrails,
    byok,

    auditLog,
    audit,
    isAdmin,
    setIsAdmin,
  }

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAppState() {
  const ctx = React.useContext(Ctx)
  if (!ctx) throw new Error("useAppState must be used inside AppStateProvider")
  return ctx
}
