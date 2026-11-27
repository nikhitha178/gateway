import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { modelById, models } from "@/lib/mock-data"
import { ModelDetail } from "@/components/marketplace/model-detail"

export function generateStaticParams() {
  return models.map((m) => ({ id: m.id }))
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const model = modelById(id)
  return { title: model ? model.name : "Model not found" }
}

export default async function ModelPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const model = modelById(id)
  if (!model) notFound()
  return <ModelDetail modelId={model.id} />
}
