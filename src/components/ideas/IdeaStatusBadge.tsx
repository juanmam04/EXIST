import type { IdeaStatus } from '../../types/idea'
import { useTranslation } from 'react-i18next'

const STATUS_STYLES: Record<IdeaStatus, string> = {
  exploring: 'border-zinc-500/30 text-zinc-400 bg-zinc-500/10',
  saved: 'border-blue-500/30 text-blue-300 bg-blue-500/10',
  refined: 'border-violet-500/30 text-violet-300 bg-violet-500/10',
  ready_to_build: 'border-emerald-500/30 text-emerald-300 bg-emerald-500/10',
  converted: 'border-exist-accent/30 text-exist-accent bg-exist-accent/10',
  archived: 'border-zinc-600/30 text-zinc-500 bg-zinc-600/10',
}

interface IdeaStatusBadgeProps {
  status: IdeaStatus
}

export function IdeaStatusBadge({ status }: IdeaStatusBadgeProps) {
  const { t } = useTranslation()
  return (
    <span
      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider ${STATUS_STYLES[status]}`}
    >
      {t(`ideas.status.${status}`)}
    </span>
  )
}
