import type { BuildStage } from '../../types/build'
import { stageLabel } from '../../lib/buildStages'

const STAGE_STYLES: Record<BuildStage, string> = {
  thinking: 'border-zinc-600 bg-zinc-500/10 text-zinc-300',
  building: 'border-exist-accent/30 bg-exist-accent/10 text-exist-accent',
  testing: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  launching: 'border-violet-500/30 bg-violet-500/10 text-violet-300',
  iterating: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
  launched: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
}

interface BuildStageBadgeProps {
  stage: BuildStage
  size?: 'sm' | 'md'
}

export function BuildStageBadge({ stage, size = 'sm' }: BuildStageBadgeProps) {
  const sizeCls = size === 'md' ? 'px-2.5 py-1 text-xs' : 'px-2 py-0.5 text-[11px]'
  return (
    <span
      className={`inline-flex items-center rounded-md border font-medium uppercase tracking-wide ${sizeCls} ${STAGE_STYLES[stage]}`}
    >
      {stageLabel(stage)}
    </span>
  )
}
