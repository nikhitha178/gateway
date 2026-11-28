import { LogoMark } from "@/components/brand/logo"
import { StatusBadge } from "@/components/shared/status-badge"
import type { Invoice } from "@/lib/mock-data"
import { dateFmt, usd } from "@/lib/format"

/** An invoice as shown in the UI — the current month can be a "draft". */
export type InvoiceRecord = Omit<Invoice, "status"> & { status: Invoice["status"] | "draft"; periodStart?: string }

export interface BillingDetails {
  company: string
  email: string
  address: string
  city: string
  country: string
  taxId: string
}

/** Printable-looking invoice document. */
export function InvoiceView({ invoice, billing }: { invoice: InvoiceRecord; billing: BillingDetails }) {
  const subtotal = invoice.amount
  const total = subtotal + invoice.tax
  return (
    <article className="rounded-2xl border bg-elevated p-6 text-sm shadow-soft" aria-label={`Invoice ${invoice.number}`}>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <LogoMark />
          <div>
            <p className="font-semibold tracking-tight">Peafox</p>
            <p className="text-xs text-muted-foreground">billing@peafox.ai</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs tracking-wider text-muted-foreground uppercase">Invoice</p>
          <p className="font-mono text-[13px] font-medium">{invoice.number}</p>
          <div className="mt-1.5 flex justify-end"><StatusBadge status={invoice.status} /></div>
        </div>
      </header>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-xs text-muted-foreground">Bill to</p>
          <p className="mt-1 font-medium">{billing.company}</p>
          <p className="text-muted-foreground">{billing.address}</p>
          <p className="text-muted-foreground">{billing.city}, {billing.country}</p>
          {billing.taxId && <p className="text-muted-foreground">Tax ID: {billing.taxId}</p>}
        </div>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1 sm:text-right">
          <dt className="text-muted-foreground">Period</dt><dd className="font-medium">{invoice.period}</dd>
          <dt className="text-muted-foreground">{invoice.status === "draft" ? "Issues on" : "Issued"}</dt><dd className="font-medium">{dateFmt(invoice.issued)}</dd>
          <dt className="text-muted-foreground">Due</dt><dd className="font-medium">{dateFmt(invoice.due)}</dd>
        </dl>
      </div>

      <table className="mt-6 w-full text-sm">
        <thead>
          <tr className="border-b text-xs text-muted-foreground">
            <th scope="col" className="py-2 text-left font-medium">Description</th>
            <th scope="col" className="py-2 text-right font-medium">Qty</th>
            <th scope="col" className="py-2 text-right font-medium">Amount</th>
          </tr>
        </thead>
        <tbody>
          {invoice.items.map((it) => (
            <tr key={it.description} className="border-b last:border-0">
              <td className="py-2.5 pr-2">{it.description}</td>
              <td className="py-2.5 text-right text-muted-foreground tabular">{it.quantity}</td>
              <td className="py-2.5 text-right tabular">{usd(it.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="mt-4 ml-auto max-w-56 space-y-1.5 border-t pt-4">
        <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal</dt><dd className="tabular">{usd(subtotal)}</dd></div>
        <div className="flex justify-between"><dt className="text-muted-foreground">Tax (8%)</dt><dd className="tabular">{usd(invoice.tax)}</dd></div>
        <div className="flex justify-between text-base font-semibold"><dt>Total</dt><dd className="tabular">{usd(total)}</dd></div>
      </dl>
    </article>
  )
}

/**
 * Download an invoice as a standalone, printable HTML document (generated in the browser —
 * no server, no PDF library). Open it and use Print → Save as PDF for a PDF copy.
 */
export function downloadInvoice(invoice: InvoiceRecord, billing: BillingDetails) {
  const esc = (v: string) => v.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!)
  const total = invoice.amount + invoice.tax
  const rows = invoice.items
    .map((it) => `<tr><td>${esc(it.description)}</td><td class="r">${esc(it.quantity)}</td><td class="r">${esc(usd(it.amount))}</td></tr>`)
    .join("")
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Invoice ${esc(invoice.number)} · Peafox</title>
<style>
  body{font:14px/1.5 -apple-system,Segoe UI,Inter,Arial,sans-serif;color:#1D1D1F;max-width:760px;margin:40px auto;padding:0 24px}
  h1{font-size:22px;margin:0;color:#172B4D} .muted{color:#6E6E73} .r{text-align:right}
  header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #D6A94D;padding-bottom:16px}
  table{width:100%;border-collapse:collapse;margin-top:24px} th,td{padding:10px 8px;border-bottom:1px solid #E5E5EA;text-align:left}
  th{font-size:12px;color:#6E6E73;font-weight:600} .tot td{border:0;padding:4px 8px} .grand td{font-weight:700;font-size:16px;color:#172B4D}
  .cols{display:flex;gap:48px;margin-top:24px} .badge{display:inline-block;padding:2px 10px;border-radius:999px;background:#FAF3E3;color:#8a6418;font-size:12px;font-weight:600;text-transform:uppercase}
  footer{margin-top:40px;font-size:12px;color:#6E6E73}
</style></head><body>
<header><div><h1>Peafox</h1><div class="muted">billing@peafox.ai</div></div>
<div class="r"><div style="font-size:18px;font-weight:700">Invoice ${esc(invoice.number)}</div><div class="muted">${esc(invoice.period)}</div><div><span class="badge">${esc(invoice.status)}</span></div></div></header>
<div class="cols"><div><div class="muted">Billed to</div><strong>${esc(billing.company)}</strong><br>${esc(billing.address)}<br>${esc(billing.city)}, ${esc(billing.country)}<br>${esc(billing.email)}<br>Tax ID: ${esc(billing.taxId)}</div>
<div><div class="muted">Issued</div>${esc(dateFmt(invoice.issued))}<div class="muted" style="margin-top:8px">Due</div>${esc(dateFmt(invoice.due))}</div></div>
<table><thead><tr><th>Description</th><th class="r">Quantity</th><th class="r">Amount</th></tr></thead><tbody>${rows}</tbody></table>
<table style="width:auto;margin-left:auto"><tbody>
<tr class="tot"><td class="muted">Subtotal</td><td class="r">${esc(usd(invoice.amount))}</td></tr>
<tr class="tot"><td class="muted">Tax</td><td class="r">${esc(usd(invoice.tax))}</td></tr>
<tr class="tot grand"><td>Total</td><td class="r">${esc(usd(total))}</td></tr></tbody></table>
<footer>Frontend demo — generated from simulated data. This is not a tax invoice.</footer>
</body></html>`
  const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }))
  const a = document.createElement("a")
  a.href = url
  a.download = `${invoice.number}.html`
  a.click()
  URL.revokeObjectURL(url)
}
