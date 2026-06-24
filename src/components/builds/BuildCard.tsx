import { Link } from 'react-router-dom'
import type { Build } from '../../types/build'
import { truncate } from '../../lib/truncate'
import { BuildStageBadge } from '../build/BuildStageBadge'
import { Button } from '../ui/Button'
import { useTranslation } from 'react-i18next'

interface BuildCardProps {
  build: Build
}

export function BuildCard({ build }: BuildCardProps) {
  const { t, i18n } = useTranslation()
  const date = new Date(build.updatedAt).toLocaleDateString(i18n.language, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
  const { workspace } = build

  return (
    <article className="group flex flex-col rounded-2xl border border-exist-border bg-exist-surface/40 p-5 transition-all duration-200 hover:border-white/[0.12] hover:bg-exist-surface/60 sm:p-6">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-lg font-medium text-white">{build.name}</h3>
          <p className="mt-1 text-sm text-zinc-500">{t('build.updated', { date })}</p>
        </div>
        <BuildStageBadge stage={workspace.stage} />
      </div>

      <p className="mb-4 flex-1 text-sm leading-relaxed text-zinc-400">
        {truncate(build.originalIdea, 120)}
      </p>

      {workspace.nextAction && (
        <div className="mb-5 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
          <p className="text-[11px] font-medium text-zinc-500">{t('build.nextStep')}</p>
          <p className="mt-0.5 text-sm text-zinc-300">{truncate(workspace.nextAction, 80)}</p>
        </div>
      )}

      <Link to={`/app/builds/${build.id}`}>
        <Button variant="secondary" className="w-full">
          {t('build.openPlan')}
        </Button>
      </Link>
    </article>
  )
}
