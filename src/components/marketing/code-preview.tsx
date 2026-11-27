"use client"

import * as React from "react"
import { CopyButton } from "@/components/shared/copy-button"
import { cn } from "@/lib/utils"

const snippets = {
  curl: `curl https://api.peafox.ai/v1/chat/completions \\
  -H "Authorization: Bearer $PEAFOX_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "claude-sonnet",
    "fallbacks": ["gpt-4o", "gemini-flash"],
    "messages": [
      { "role": "user", "content": "Summarise our Q3 usage" }
    ]
  }'`,
  typescript: `import Peafox from "peafox"

const client = new Peafox({ apiKey: process.env.PEAFOX_API_KEY })

const reply = await client.chat.completions.create({
  model: "claude-sonnet",
  fallbacks: ["gpt-4o", "gemini-flash"],
  messages: [{ role: "user", content: "Summarise our Q3 usage" }],
})`,
  python: `from peafox import Peafox

client = Peafox()  # reads PEAFOX_API_KEY

reply = client.chat.completions.create(
    model="claude-sonnet",
    fallbacks=["gpt-4o", "gemini-flash"],
    messages=[{"role": "user", "content": "Summarise our Q3 usage"}],
)`,
}
type Lang = keyof typeof snippets
const labels: Record<Lang, string> = { curl: "cURL", typescript: "TypeScript", python: "Python" }

/** Illustrative snippet only — the endpoint shown is not called by this demo. */
export function CodePreview({ className }: { className?: string }) {
  const [lang, setLang] = React.useState<Lang>("curl")
  return (
    <div className={cn("overflow-hidden rounded-3xl border bg-[#0d1424] text-[#e6e9ef] shadow-lift dark:bg-elevated", className)}>
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2.5">
        <div className="flex gap-1.5" aria-hidden>
          <span className="size-2.5 rounded-full bg-white/15" />
          <span className="size-2.5 rounded-full bg-white/15" />
          <span className="size-2.5 rounded-full bg-white/15" />
        </div>
        <div role="tablist" aria-label="Code language" className="ml-3 flex gap-1">
          {(Object.keys(snippets) as Lang[]).map((l) => (
            <button
              key={l}
              type="button"
              role="tab"
              aria-selected={lang === l}
              onClick={() => setLang(l)}
              className={cn("rounded-md px-2.5 py-1 text-xs font-medium text-white/55 transition-colors hover:text-white", lang === l && "bg-white/10 text-white")}
            >
              {labels[l]}
            </button>
          ))}
        </div>
        <CopyButton value={snippets[lang]} label="Snippet copied" className="ml-auto text-white/60 hover:bg-white/10 hover:text-white" />
      </div>
      <pre className="relative overflow-x-auto p-5 font-mono text-[12.5px] leading-relaxed" role="tabpanel">
        <code>{snippets[lang]}</code>
      </pre>
    </div>
  )
}
