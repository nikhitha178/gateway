"use client"

import * as React from "react"
import { apiKeys as seedKeys, orgs, transactions as seedTxns, type ApiKey, type Org, type Transaction } from "@/lib/mock-data"

/**
 * Client-only demo state shared across screens (survives client-side
 * navigation, resets on full reload). Nothing here talks to a server.
 */
interface AppState {
  org: Org
  orgs: Org[]
  setOrgId: (id: string) => void
  createOrg: (name: string) => void
  balance: number
  transactions: Transaction[]
  topUp: (amount: number, method: string) => void
  keys: ApiKey[]
  createKey: (input: Pick<ApiKey, "name" | "scopes" | "environment" | "monthlyLimit">) => { key: ApiKey; secret: string }
  revokeKey: (id: string) => void
  renameKey: (id: string, name: string) => void
  isAdmin: boolean
  setIsAdmin: (v: boolean) => void
}

const Ctx = React.createContext<AppState | null>(null)

function randomSecret(env: ApiKey["environment"]) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789"
  let s = ""
  const buf = new Uint32Array(40)
  crypto.getRandomValues(buf)
  buf.forEach((v) => (s += chars[v % chars.length]))
  return `pfx_${env === "production" ? "live" : "test"}_${s}`
}

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [orgList, setOrgList] = React.useState<Org[]>(orgs)
  const [orgId, setOrgId] = React.useState(orgs[0].id)
  const [balance, setBalance] = React.useState(orgs[0].balance)
  const [transactions, setTransactions] = React.useState<Transaction[]>(seedTxns)
  const [keys, setKeys] = React.useState<ApiKey[]>(seedKeys)
  const [isAdmin, setIsAdmin] = React.useState(true)

  const org = orgList.find((o) => o.id === orgId) ?? orgList[0]

  const value: AppState = {
    org,
    orgs: orgList,
    setOrgId: (id) => {
      setOrgId(id)
      const next = orgList.find((o) => o.id === id)
      if (next) setBalance(next.balance)
    },
    createOrg: (name) => {
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")
      const o: Org = { id: `org_${slug}_${Date.now()}`, name, slug, plan: "Starter", members: 1, balance: 0, monthlySpend: 0, status: "trial", country: "United States", created: new Date().toISOString(), owner: "Ava Mitchell" }
      setOrgList((l) => [...l, o])
      setOrgId(o.id)
      setBalance(0)
    },
    balance,
    transactions,
    topUp: (amount, method) => {
      setBalance((b) => +(b + amount).toFixed(2))
      setTransactions((t) => [
        { id: `txn_${9022 + t.length}`, date: new Date().toISOString(), type: "top-up", description: "Wallet top-up (demo)", amount, status: "completed", method },
        ...t,
      ])
    },
    keys,
    createKey: (input) => {
      const secret = randomSecret(input.environment)
      const key: ApiKey = { id: `key_${Date.now()}`, prefix: secret.slice(0, 13), created: new Date().toISOString(), lastUsed: null, status: "active", spend: 0, ...input }
      setKeys((k) => [key, ...k])
      return { key, secret }
    },
    revokeKey: (id) => setKeys((k) => k.map((x) => (x.id === id ? { ...x, status: "revoked" } : x))),
    renameKey: (id, name) => setKeys((k) => k.map((x) => (x.id === id ? { ...x, name } : x))),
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
