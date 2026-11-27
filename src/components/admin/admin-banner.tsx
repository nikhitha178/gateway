import { ShieldCheck } from "lucide-react"
import { PageHeader } from "@/components/shared/page-header"

/** Small eyebrow shown on every admin page. */
export function AdminEyebrow() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-icon-gold-bg px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-icon-gold uppercase ring-1 ring-gold/25">
      <ShieldCheck className="size-3.5" strokeWidth={1.75} aria-hidden /> Admin console
    </span>
  )
}

/** PageHeader with the admin eyebrow — keeps all admin screens consistent (title lives in the toolbar). */
export function AdminPageHeader({ title, description, actions }: { title: string; description?: React.ReactNode; actions?: React.ReactNode }) {
  return <PageHeader title={title} eyebrow={<AdminEyebrow />} description={description} actions={actions} />
}
