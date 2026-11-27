"use client"

import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"

export function usePagination<T>(items: T[], pageSize = 10) {
  const [page, setPage] = React.useState(1)
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize))
  const current = Math.min(page, pageCount)
  const slice = items.slice((current - 1) * pageSize, current * pageSize)
  return { page: current, setPage, pageCount, slice, total: items.length, pageSize }
}

export function Pagination({ page, pageCount, total, pageSize, setPage }: { page: number; pageCount: number; total: number; pageSize: number; setPage: (p: number) => void }) {
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1
  const to = Math.min(total, page * pageSize)
  const pages = Array.from({ length: pageCount }, (_, i) => i + 1).filter((p) => p === 1 || p === pageCount || Math.abs(p - page) <= 1)
  return (
    <nav aria-label="Pagination" className="flex flex-col items-center justify-between gap-3 pt-4 text-sm text-muted-foreground sm:flex-row">
      <span className="tabular">
        Showing {from}–{to} of {total}
      </span>
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="icon-sm" onClick={() => setPage(page - 1)} disabled={page <= 1} aria-label="Previous page">
          <ChevronLeft />
        </Button>
        {pages.map((p, i) => (
          <React.Fragment key={p}>
            {i > 0 && p - pages[i - 1] > 1 && <span className="px-1">…</span>}
            <Button variant={p === page ? "secondary" : "ghost"} size="icon-sm" onClick={() => setPage(p)} aria-current={p === page ? "page" : undefined} className="tabular">
              {p}
            </Button>
          </React.Fragment>
        ))}
        <Button variant="ghost" size="icon-sm" onClick={() => setPage(page + 1)} disabled={page >= pageCount} aria-label="Next page">
          <ChevronRight />
        </Button>
      </div>
    </nav>
  )
}
