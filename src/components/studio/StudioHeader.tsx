import { Link } from 'react-router-dom'
import type { Build } from '../../types/build'
import type { StudioStatus } from '../../types/studio'
import { Logo } from '../brand/Logo'
import { BuildStageBadge } from '../build/BuildStageBadge'
import { StudioStatusBadge } from './StudioStatusBadge'
import { Button } from '../ui/Button'
import { LanguageSelector } from '../ui/LanguageSelector'
import { useTranslation } from 'react-i18next'

interface StudioHeaderProps {
  build: Build
  status: StudioStatus
  launchScore: number
  versionNumber: number
  pageCount: number
  feedback: string | null
  realDeploy?: boolean
  deploying?: boolean
  deployUrl?: string | null
  onSave: () => void
  onPublish: () => void
  onDeploy?: () => void
  onExport: () => void
}

export function StudioHeader({
  build,
  status,
  launchScore,
  versionNumber,
  pageCount,
  feedback,
  realDeploy = false,
  deploying = false,
  deployUrl,
  onSave,
  onPublish,
  onDeploy,
  onExport,
}: StudioHeaderProps) {
  const { t } = useTranslation()

  return (
    <header className="relative z-20 shrink-0 border-b border-white/[0.06] bg-[#09090b]/80 backdrop-blur-xl">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <Link to="/" className="shrink-0 opacity-85 transition-opacity hover:opacity-100">
            <Logo />
          </Link>
          <div className="hidden h-8 w-px bg-white/[0.08] sm:block" aria-hidden />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-base font-semibold tracking-tight text-white">{build.name}</h1>
              <span className="hidden rounded-full border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-[10px] text-zinc-400 sm:inline">
                Build Studio
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <BuildStageBadge stage={build.workspace.stage} size="sm" />
              <StudioStatusBadge status={status} />
              {versionNumber > 0 && (
                <span className="text-[11px] text-zinc-500">
                  {t('studio.headerStats', { version: versionNumber, pages: pageCount })}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
          {feedback && (
            <span
              className="max-w-[220px] truncate rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-200 sm:max-w-xs"
              title={feedback}
            >
              {feedback}
            </span>
          )}

          <div
            className="flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1"
            title={t('studio.drawerTabs.launch')}
          >
            <span className="relative flex h-7 w-7 items-center justify-center">
              <svg className="-rotate-90" width="28" height="28" viewBox="0 0 28 28" aria-hidden>
                <circle cx="14" cy="14" r="11" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="2.5" />
                <circle
                  cx="14"
                  cy="14"
                  r="11"
                  fill="none"
                  stroke="url(#studioLaunchGrad)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeDasharray={`${(launchScore / 100) * 69.1} 69.1`}
                />
                <defs>
                  <linearGradient id="studioLaunchGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#0a84ff" />
                    <stop offset="100%" stopColor="#34d399" />
                  </linearGradient>
                </defs>
              </svg>
              <span className="absolute text-[8px] font-semibold text-zinc-300">{launchScore}</span>
            </span>
            <span className="hidden text-[10px] text-zinc-500 sm:inline">{t('studio.drawerTabs.launch')}</span>
          </div>

          <LanguageSelector compact />

          <div className="hidden items-center gap-1.5 sm:flex">
            <Link to={`/app/builds/${build.id}`}>
              <Button variant="ghost" size="sm">{t('studio.backToWorkspace')}</Button>
            </Link>
            <Button variant="secondary" size="sm" onClick={onSave}>
              {t('studio.saveVersion')}
            </Button>
            <Button variant="secondary" size="sm" onClick={onPublish} disabled={realDeploy}>
              {t('studio.publishPreview')}
            </Button>
            <Button variant="ghost" size="sm" onClick={onExport}>
              {t('studio.export')}
            </Button>
            {realDeploy ? (
              deployUrl ? (
                <a href={deployUrl} target="_blank" rel="noreferrer">
                  <Button variant="secondary" size="sm">{t('studio.deploy.openUrl')}</Button>
                </a>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={deploying}
                  onClick={() => onDeploy?.()}
                >
                  {deploying ? t('studio.deploy.inProgress') : t('studio.deploy.action')}
                </Button>
              )
            ) : (
              <Button variant="ghost" size="sm" disabled title={t('studio.deployLater')}>
                {t('studio.deployLater')}
              </Button>
            )}
          </div>

          <div className="flex gap-1.5 sm:hidden">
            <Button variant="secondary" size="sm" onClick={onSave}>
              {t('studio.saveVersion')}
            </Button>
            <Link to={`/app/builds/${build.id}`}>
              <Button variant="ghost" size="sm">←</Button>
            </Link>
          </div>
        </div>
      </div>
    </header>
  )
}
