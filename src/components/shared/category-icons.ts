import { AudioLines, Boxes, Brain, Code2, Eye, ImageIcon, LayoutGrid, type LucideIcon, MessageSquare } from "lucide-react"
import type { Category } from "@/lib/mock-data"

/** One icon per model category — rendered in the gold (AI) tone. */
export const categoryIcons: Record<Category | "All", LucideIcon> = {
  All: LayoutGrid,
  Chat: MessageSquare,
  Reasoning: Brain,
  Code: Code2,
  Vision: Eye,
  Embeddings: Boxes,
  Image: ImageIcon,
  Audio: AudioLines,
}
