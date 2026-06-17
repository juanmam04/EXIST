import type { StudioStatus } from '../../types/studio'
import { useTranslation } from 'react-i18next'

const STYLES: Record<StudioStatus, string> = {
  ready: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300',
  thinking: 'border-amber-500/25 bg-amber-500/10 text-amber-200',
  applying: 'border-blue-500/25 bg-blue-500/10 text-blue-200',
  running: 'border-exist-accent/25 bg-exist-accent/10 text-exist-accent',
  error: 'border-red-500/25 bg-red-500/10 text-red-300',
}

const DOT: Record<StudioStatus, string> = {
  ready: 'bg-emerald-400',
  thinking: 'bg-amber-400 animate-pulse',
  applying: 'bg-blue-400 animate-pulse',
  running: 'bg-exist-accent animate-pulse',
  error: 'bg-red-400',
}

export function StudioStatusBadge({ status }: { status: StudioStatus }) {
  const { t } = useTranslation()
  const label = t(`studio.status.${status}`)

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium ${STYLES[status]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${DOT[status]}`} aria-hidden />
      {label}
    </span>
  )
}
