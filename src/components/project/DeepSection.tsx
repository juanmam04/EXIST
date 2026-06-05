import type { ExecutionSystem, DeepSectionId } from '../../types/executionSystem'
import { AIBuildPack } from './AIBuildPack'
import { Button } from '../ui/Button'
import { useState } from 'react'

interface DeepSectionProps {
  sectionId: DeepSectionId
  data: ExecutionSystem
}

function SectionBlock({ title, children }: { title: string; children: React.ReactNode }) {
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

function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <Button variant="secondary" size="sm" onClick={handleCopy}>
      {copied ? 'Copied' : label}
    </Button>
  )
}

export function DeepSection({ sectionId, data }: DeepSectionProps) {
  const { product, build, launch, risks, aiBuildPack } = data

  if (sectionId === 'product') {
    return (
      <div className="space-y-8 rounded-xl border border-exist-border bg-exist-surface/50 p-6 sm:p-8">
        <SectionBlock title="Product thesis">{product.thesis}</SectionBlock>
        <SectionBlock title="Target user">{product.targetUser}</SectionBlock>
        <SectionBlock title="Core problem">{product.coreProblem}</SectionBlock>
        <SectionBlock title="Core loop">{product.coreLoop}</SectionBlock>
      </div>
    )
  }

  if (sectionId === 'build') {
    return (
      <div className="space-y-8 rounded-xl border border-exist-border bg-exist-surface/50 p-6 sm:p-8">
        <SectionBlock title="Feature map">
          <ListItems items={build.featureMap} />
        </SectionBlock>
        <SectionBlock title="Screens needed">
          <ListItems items={build.screens} />
        </SectionBlock>
        <SectionBlock title="Data model">
          <ListItems items={build.dataModel} />
        </SectionBlock>
        <SectionBlock title="Build order">
          <ListItems items={build.buildOrder} />
        </SectionBlock>
      </div>
    )
  }

  if (sectionId === 'launch') {
    return (
      <div className="space-y-8 rounded-xl border border-exist-border bg-exist-surface/50 p-6 sm:p-8">
        <SectionBlock title="Landing positioning">{launch.positioning}</SectionBlock>
        <SectionBlock title="First users">{launch.firstUsers}</SectionBlock>
        <SectionBlock title="Launch channels">
          <ListItems items={launch.channels} />
        </SectionBlock>
        <SectionBlock title="First launch post">
          <div className="flex flex-col gap-4">
            <pre className="whitespace-pre-wrap rounded-lg border border-exist-border bg-exist-bg p-4 font-sans text-sm leading-relaxed text-zinc-300">
              {launch.firstLaunchPost}
            </pre>
            <div>
              <CopyButton text={launch.firstLaunchPost} label="Copy launch post" />
            </div>
          </div>
        </SectionBlock>
      </div>
    )
  }

  if (sectionId === 'risks') {
    return (
      <div className="space-y-8 rounded-xl border border-exist-border bg-exist-surface/50 p-6 sm:p-8">
        <SectionBlock title="Weak assumptions">
          <ListItems items={risks.weakAssumptions} />
        </SectionBlock>
        <SectionBlock title="Why this could fail">
          <ListItems items={risks.whyItCouldFail} />
        </SectionBlock>
        <SectionBlock title="What to validate first">
          <ListItems items={risks.validateFirst} />
        </SectionBlock>
      </div>
    )
  }

  if (sectionId === 'aiBuildPack') {
    return <AIBuildPack data={aiBuildPack} />
  }

  return null
}
