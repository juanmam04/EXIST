import { useState } from 'react'
import type { Build } from '../../../types/build'
import { Button } from '../../ui/Button'

export function BuildPackTab({ build }: { build: Build }) {
  const [copied, setCopied] = useState(false)
  const { executionSystem, workspace } = build
  const currentSession =
    workspace.sessions.find((s) => s.status === 'in_progress') ?? workspace.sessions[0]
  const pack = executionSystem.aiBuildPack

  const fullText = [
    '## PROJECT CONTEXT',
    pack.projectContext,
    '',
    '## CURRENT SESSION',
    `Session ${currentSession.number}: ${currentSession.title}`,
    currentSession.aiInstruction,
    '',
    '## FEATURE INSTRUCTIONS',
    ...pack.productRequirements.map((r) => `• ${r}`),
    '',
    '## TESTING CHECKLIST',
    ...pack.testingChecklist.map((t) => `☐ ${t}`),
    '',
    '## DEPLOY CHECKLIST',
    '☐ Environment variables set',
    '☐ Production build passes',
    '☐ Smoke test on staging',
    '☐ Rollback plan ready',
  ].join('\n')

  const handleCopy = async () => {
    await navigator.clipboard.writeText(fullText)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button variant="secondary" size="sm" onClick={handleCopy}>
          {copied ? 'Copied' : 'Copy session pack'}
        </Button>
      </div>

      <section className="space-y-2">
        <h3 className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
          Global project context
        </h3>
        <p className="text-sm leading-relaxed text-zinc-300">{pack.projectContext}</p>
      </section>

      <section className="space-y-2 rounded-xl border border-exist-accent/20 bg-exist-accent/5 p-4">
        <h3 className="text-[10px] font-medium uppercase tracking-wider text-exist-accent">
          Current session instruction
        </h3>
        <p className="text-sm font-medium text-white">
          Session {String(currentSession.number).padStart(2, '0')} — {currentSession.title}
        </p>
        <p className="text-sm leading-relaxed text-zinc-300">{currentSession.aiInstruction}</p>
      </section>

      <section className="space-y-2">
        <h3 className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
          Bug fix template
        </h3>
        <pre className="rounded-lg border border-exist-border bg-exist-bg p-3 text-xs leading-relaxed text-zinc-400">
          {`Describe the bug:\nExpected behavior:\nSteps to reproduce:\nFiles likely involved:`}
        </pre>
      </section>

      <section className="space-y-2">
        <h3 className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
          Testing checklist
        </h3>
        <ul className="space-y-1">
          {pack.testingChecklist.map((item) => (
            <li key={item} className="text-sm text-zinc-400">
              ☐ {item}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
