import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { OrgDetail } from "@/components/access/org-detail"
import { orgs } from "@/lib/mock-data"

export function generateStaticParams() {
  return orgs.map((o) => ({ id: o.id }))
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  return { title: orgs.find((o) => o.id === id)?.name ?? "Organization" }
}

export default async function OrganizationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!orgs.some((o) => o.id === id)) notFound()
  return <OrgDetail id={id} />
}
