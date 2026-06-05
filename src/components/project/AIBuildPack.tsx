import { useState } from 'react'
import type { AIBuildPackSection } from '../../types/executionSystem'
import { formatFullPack } from '../../lib/formatAIBuildPack'
import { Button } from '../ui/Button'

interface AIBuildPackProps {
  data: AIBuildPackSection
}

function PackBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <h3 className="text-xs font-medium tracking-wider text-exist-muted uppercase">{title}</h3>
      <div className="text-[15px] leading-relaxed text-zinc-300">{children}</div>
    </div>
  )
}

function ListItems({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2">
      {items.map((item, i) => (
        <li key={i} className="flex gap-3">
          <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-exist-accent/60" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  )
}

export function AIBuildPack({ data }: AIBuildPackProps) {
  const [copied, setCopied] = useState(false)
  const fullText = formatFullPack(data)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(fullText)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="space-y-6 rounded-xl border border-exist-border bg-exist-surface/50 p-6 sm:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-exist-muted">
          Copy this into your AI builder of choice.
        </p>
        <Button variant="secondary" size="sm" onClick={handleCopy}>
          {copied ? 'Copied' : 'Copy full pack'}
        </Button>
      </div>

      <div className="space-y-8">
        <PackBlock title="Project context">{data.projectContext}</PackBlock>
        <PackBlock title="Product requirements">
          <ListItems items={data.productRequirements} />
        </PackBlock>
        <PackBlock title="Build sequence">
          <ol className="space-y-2">
            {data.buildSequence.map((step, i) => (
              <li key={i} className="flex gap-3">
                <span className="text-exist-muted">{i + 1}.</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </PackBlock>
        <PackBlock title="Implementation rules">
          <ListItems items={data.implementationRules} />
        </PackBlock>
        <PackBlock title="First instruction">
          <p className="rounded-lg border border-exist-accent/20 bg-exist-accent/5 p-4 text-white">
            {data.firstInstruction}
          </p>
        </PackBlock>
        <PackBlock title="Testing checklist">
          <ul className="space-y-2">
            {data.testingChecklist.map((item, i) => (
              <li key={i} className="flex gap-3 text-zinc-300">
                <span className="text-exist-muted">☐</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </PackBlock>
      </div>
    </div>
  )
}
