import type { StudioProposal } from '../../types/studio'
import { Button } from '../ui/Button'
import { useTranslation } from 'react-i18next'

interface AgentPlanCardProps {
  proposal: StudioProposal
  onApply: () => void
  onModify: () => void
  onCancel: () => void
  disabled?: boolean
}

export function AgentPlanCard({
  proposal,
  onApply,
  onModify,
  onCancel,
  disabled,
}: AgentPlanCardProps) {
  const { t } = useTranslation()
  const affectedAreas = proposal.agentAffectedAreas ?? []

  return (
    <div className="mt-3 space-y-3 rounded-xl border border-exist-accent/25 bg-gradient-to-br from-exist-accent/[0.08] to-transparent p-4">
      <div>
        <p className="text-[10px] font-medium uppercase tracking-wider text-exist-accent">
          {t('studio.agent.planTitle')}
        </p>
        <ul className="mt-2 space-y-1">
          {proposal.proposedChanges.map((c) => (
            <li key={c} className="flex gap-2 text-sm text-zinc-300">
              <span className="text-exist-accent">·</span>
              <span>{c}</span>
            </li>
          ))}
        </ul>
      </div>

      {affectedAreas.length > 0 && (
        <div>
          <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
            {t('studio.agent.affectedAreas')}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {affectedAreas.map((area) => (
              <span
                key={area}
                className="rounded-full border border-white/10 bg-black/30 px-2 py-0.5 text-[10px] text-zinc-400"
              >
                {area}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2 pt-1">
        <Button size="sm" onClick={onApply} disabled={disabled}>
          {t('studio.agent.apply')}
        </Button>
        <Button size="sm" variant="secondary" onClick={onModify} disabled={disabled}>
          {t('studio.agent.modify')}
        </Button>
        <Button size="sm" variant="ghost" onClick={onCancel} disabled={disabled}>
          {t('studio.agent.cancel')}
        </Button>
      </div>
    </div>
  )
}
