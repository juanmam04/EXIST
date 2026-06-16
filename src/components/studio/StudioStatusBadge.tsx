import type { StudioStatus } from '../../types/studio'

const LABELS: Record<StudioStatus, string> = {
  ready: 'Ready',
  thinking: 'Thinking',
  applying: 'Applying',
  running: 'Running',
  error: 'Error',
}

const STYLES: Record<StudioStatus, string> = {
  ready: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  thinking: 'border-amber-500/30 bg-amber-500/10 text-amber-200',
  applying: 'border-blue-500/30 bg-blue-500/10 text-blue-200',
  running: 'border-exist-accent/30 bg-exist-accent/10 text-exist-accent',
  error: 'border-red-500/30 bg-red-500/10 text-red-300',
}

export function StudioStatusBadge({ status }: { status: StudioStatus }) {
  return (
    <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider ${STYLES[status]}`}>
      {LABELS[status]}
    </span>
  )
}
