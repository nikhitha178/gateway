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
