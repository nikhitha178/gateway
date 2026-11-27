"use client"

import * as React from "react"
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react"
import { cn } from "@/lib/utils"

export type SortDir = "asc" | "desc"

export function useSort<T>(items: T[], initialKey: keyof T, initialDir: SortDir = "desc") {
  const [key, setKey] = React.useState<keyof T>(initialKey)
  const [dir, setDir] = React.useState<SortDir>(initialDir)
  const sorted = React.useMemo(() => {
    const copy = [...items]
    copy.sort((a, b) => {
      const av = a[key]
      const bv = b[key]
      const r = typeof av === "number" && typeof bv === "number" ? av - bv : String(av).localeCompare(String(bv))
      return dir === "asc" ? r : -r
    })
    return copy
  }, [items, key, dir])
  const toggle = (k: keyof T) => {
    if (k === key) setDir((d) => (d === "asc" ? "desc" : "asc"))
    else {
      setKey(k)
      setDir("desc")
    }
  }
  /** Convenience: props for a SortHeader bound to column k. */
  const headerProps = (k: keyof T) => ({ active: key === k, dir, onClick: () => toggle(k) })
  return { sorted, key, dir, toggle, headerProps }
}

/** Header button for sortable table columns. */
export function SortHeader({ label, active, dir, onClick, align = "left" }: { label: string; active: boolean; dir: SortDir; onClick: () => void; align?: "left" | "right" }) {
  const Icon = !active ? ChevronsUpDown : dir === "asc" ? ArrowUp : ArrowDown
  return (
    <button type="button" onClick={onClick} className={cn("inline-flex items-center gap-1 rounded hover:text-foreground", align === "right" && "flex-row-reverse", active && "text-foreground")}>
      {label}
      <Icon className="size-3.5 opacity-70" aria-hidden />
      <span className="sr-only">{active ? (dir === "asc" ? "sorted ascending" : "sorted descending") : "sortable"}</span>
    </button>
  )
}
