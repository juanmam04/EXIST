import type { AgentWorkingStep } from '../../types/studio'
import { useTranslation } from 'react-i18next'

const STATUS_ICON: Record<AgentWorkingStep['status'], string> = {
  waiting: '○',
  running: '◉',
  done: '✓',
  failed: '×',
}

function StepRow({ step }: { step: AgentWorkingStep }) {
  const active = step.status === 'running'
  const done = step.status === 'done'
  const failed = step.status === 'failed'

  return (
    <li
      className={`flex gap-3 rounded-xl px-2 py-2 ${
        active ? 'bg-exist-accent/10 ring-1 ring-exist-accent/20' : ''
      }`}
    >
      <span
        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center text-[11px] font-bold ${
          done ? 'text-emerald-400' : active ? 'text-exist-accent' : failed ? 'text-red-400' : 'text-zinc-600'
        }`}
        aria-hidden
      >
        {active ? (
          <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-exist-accent/30 border-t-exist-accent" />
        ) : (
          STATUS_ICON[step.status]
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className={`text-xs font-medium ${active || done ? 'text-zinc-200' : 'text-zinc-500'}`}>
          {step.label}
        </p>
        {step.description && step.description !== '…' && (
          <p className={`mt-0.5 text-[11px] leading-relaxed ${active ? 'text-zinc-400' : 'text-zinc-500'}`}>
            {step.description}
          </p>
        )}
      </div>
    </li>
  )
}

interface AgentWorkingStepsProps {
  steps: AgentWorkingStep[]
  compact?: boolean
}

export function AgentWorkingSteps({ steps, compact }: AgentWorkingStepsProps) {
  const { t } = useTranslation()

  if (!steps.length) return null

  return (
    <div className={compact ? 'mt-2' : 'mt-3'}>
      <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
        {t('studio.agent.workingTitle')}
      </p>
      <ol className={`space-y-0.5 ${compact ? 'mt-1.5' : 'mt-2'}`}>
        {steps.map((step) => (
          <StepRow key={step.id} step={step} />
        ))}
      </ol>
    </div>
  )
}
