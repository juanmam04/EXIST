import { Link } from 'react-router-dom'
import type { Build } from '../../types/build'
import { migrateStudioState, getLaunchScore, getLaunchBlockers } from '../../services/buildStudioService'
import { Button } from '../ui/Button'
import { useTranslation } from 'react-i18next'

interface StudioWorkspaceCardProps {
  build: Build
  onOpenStudio: () => void
  canAccess: boolean
}

export function StudioWorkspaceCard({ build, onOpenStudio, canAccess }: StudioWorkspaceCardProps) {
  const { t } = useTranslation()
  const studio = migrateStudioState(build.workspace.studio, build)
  const activeVersion = studio.versions.find((v) => v.id === studio.activeVersionId)
  const score = getLaunchScore(studio.launchReadiness)
  const blockers = getLaunchBlockers(studio.launchReadiness)

  return (
    <div className="rounded-xl border border-exist-accent/20 bg-exist-accent/[0.04] p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-exist-accent">{t('studio.workspaceCard.title')}</p>
          <p className="mt-1 text-sm text-zinc-300">
            {activeVersion
              ? t('studio.workspaceCard.step', {
                  number: activeVersion.number,
                  title: activeVersion.title.slice(0, 50),
                })
              : t('studio.workspaceCard.notStarted')}
          </p>
        </div>
        <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-300">
          {t('studio.workspaceCard.launch', { score })}
        </span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-[10px] text-zinc-500">
        <span>{t('studio.workspaceCard.pages', { count: studio.appState.pages.length })}</span>
        {blockers[0] && (
          <>
            <span>·</span>
            <span className="text-amber-400">{t('studio.workspaceCard.blocker', { text: blockers[0] })}</span>
          </>
        )}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {canAccess ? (
          <Link to={`/app/builds/${build.id}/studio`}>
            <Button size="sm">{t('build.openStudio')}</Button>
          </Link>
        ) : (
          <Button size="sm" onClick={onOpenStudio}>
            {t('build.openStudio')}
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={() => {}}>
          {t('studio.workspaceCard.nextGenerateMvp')}
        </Button>
      </div>
    </div>
  )
}
