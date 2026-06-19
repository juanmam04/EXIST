import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { StudioState, StudioVersion } from '../../types/studio'
import { Button } from '../ui/Button'
import { STUDIO_CAPABILITIES } from '../../lib/studioConfig'
import { isPreviewOnly, isRepoConnected } from '../../lib/githubStudioState'

const EXPLAIN_KEYS = ['github', 'repository', 'commit', 'pullRequest', 'branch', 'deploy'] as const

function ExplainButton({ term }: { term: (typeof EXPLAIN_KEYS)[number] }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  return (
    <span className="inline">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="ml-1 text-[10px] text-zinc-600 underline-offset-2 hover:text-zinc-400 hover:underline"
      >
        {t('studio.github.explainThis')}
      </button>
      {open && (
        <p className="mt-1 rounded-lg border border-white/[0.06] bg-black/20 px-2 py-1.5 text-[11px] leading-relaxed text-zinc-400">
          {t(`studio.github.explain.${term}`)}
        </p>
      )}
    </span>
  )
}

function StatusBadge({ studio }: { studio: StudioState }) {
  const { t } = useTranslation()
  if (isPreviewOnly(studio)) {
    return (
      <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] text-amber-300">
        {t('studio.github.badgePreviewOnly')}
      </span>
    )
  }
  if (studio.gitSync.unsyncedVersionIds.length > 0) {
    return (
      <span className="rounded-full border border-orange-500/30 bg-orange-500/10 px-2 py-0.5 text-[10px] text-orange-300">
        {t('studio.github.badgeUnsynced')}
      </span>
    )
  }
  return null
}

interface SourceControlPanelProps {
  studio: StudioState
  activeVersion?: StudioVersion
  busy?: boolean
  onConnectGitHub: () => void
  onDisconnectGitHub: () => void
  onRefreshGitHub?: () => void
  onCreateRepo: () => void
  onUseExistingRepo: () => void
  onCreatePr: () => void
  onCommitMain: () => void
  onDisconnectRepo: () => void
}

export function SourceControlPanel({
  studio,
  activeVersion,
  busy = false,
  onConnectGitHub,
  onDisconnectGitHub,
  onRefreshGitHub,
  onCreateRepo,
  onUseExistingRepo,
  onCreatePr,
  onCommitMain,
  onDisconnectRepo,
}: SourceControlPanelProps) {
  const { t } = useTranslation()
  const { gitSync, githubConnection, repoConnection } = studio
  const connected = githubConnection.connected
  const repoReady = isRepoConnected(studio)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge studio={studio} />
        {gitSync.isMock && (
          <span className="rounded-full border border-zinc-700 px-2 py-0.5 text-[10px] text-zinc-500">
            {t('studio.github.mockDevMode')}
          </span>
        )}
      </div>

      {!gitSync.isMock && STUDIO_CAPABILITIES.realGitHub && connected && !githubConnection.isMock && (
        <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 text-xs leading-relaxed text-emerald-200">
          {t('studio.github.realModeBanner', { user: githubConnection.githubUser ?? '' })}
        </div>
      )}

      {STUDIO_CAPABILITIES.realGitHub && !connected && (
        <div className="rounded-lg border border-zinc-600/40 bg-zinc-900/40 px-3 py-2 text-xs leading-relaxed text-zinc-400">
          {t('studio.github.realModeAvailable')}
        </div>
      )}

      {gitSync.isMock && (
        <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-xs leading-relaxed text-amber-200">
          {t('studio.github.mockModeBanner')}
        </div>
      )}

      <div className="rounded-lg border border-white/[0.08] bg-white/[0.02] p-3">
        <p className="text-[10px] uppercase tracking-wider text-zinc-500">{t('studio.github.accountTitle')}</p>
        {connected && githubConnection.isMock && (
          <p className="mt-2 text-xs text-amber-300/90">{t('studio.github.mockAccountHint')}</p>
        )}
        {connected ? (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-medium text-white">
                {githubConnection.githubUser
                  ? t('studio.github.accountConnected', { user: githubConnection.githubUser })
                  : t('studio.github.accountConnectedGeneric')}
              </p>
              {githubConnection.installedAt && (
                <p className="mt-0.5 text-[11px] text-zinc-500">
                  {new Date(githubConnection.installedAt).toLocaleDateString()}
                </p>
              )}
            </div>
            <Button
              size="sm"
              variant="secondary"
              disabled={busy}
              onClick={onDisconnectGitHub}
              className="text-red-300 hover:text-red-200"
            >
              {t('studio.github.disconnectGitHub')}
            </Button>
          </div>
        ) : (
          <div className="mt-2 space-y-2">
            <p className="text-sm text-zinc-400">{t('studio.github.accountDisconnected')}</p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" disabled={busy} onClick={onConnectGitHub}>
                {t('studio.github.linkGitHub')}
              </Button>
              {STUDIO_CAPABILITIES.realGitHub && onRefreshGitHub && (
                <Button size="sm" variant="secondary" disabled={busy} onClick={onRefreshGitHub}>
                  {t('studio.github.refreshConnection')}
                </Button>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
        <p className="text-[10px] uppercase tracking-wider text-zinc-500">{t('studio.drawer.gitStatus')}</p>
        <p className="mt-1 text-sm text-white">{t(`studio.github.status.${gitSync.status}`, { defaultValue: gitSync.status.replace(/_/g, ' ') })}</p>
        <div className="mt-2 space-y-0.5 text-[11px] text-zinc-500">
          <p>
            {t('studio.github.layerPreview')}
            <ExplainButton term="github" />
          </p>
          <p>{t('studio.github.layerVersion')}</p>
          <p>{t('studio.github.layerGitHub')}</p>
          <p>
            {t('studio.github.layerDeploy')}
            <ExplainButton term="deploy" />
          </p>
        </div>
      </div>

      {!connected && (
        <div className="space-y-2">
          <p className="text-sm text-zinc-300">{t('studio.github.requireCopy')}</p>
          <p className="text-xs text-zinc-500">{t('studio.github.permissionsCopy')}</p>
        </div>
      )}

      {connected && !repoReady && (
        <div className="space-y-2">
          <p className="text-sm text-zinc-300">{t('studio.github.selectRepoTitle')}</p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={onCreateRepo}>{t('studio.github.createNewRepo')}</Button>
            <Button size="sm" variant="secondary" onClick={onUseExistingRepo}>{t('studio.github.useExistingRepo')}</Button>
          </div>
        </div>
      )}

      {repoReady && repoConnection && (
        <div className="space-y-3 rounded-lg border border-exist-border p-3">
          <div>
            <p className="text-sm font-medium text-white">{repoConnection.repo.fullName}</p>
            <p className="text-xs text-zinc-500">
              {repoConnection.repo.visibility} · {t('studio.drawer.branch')}: {gitSync.currentBranch ?? repoConnection.currentBranch}
            </p>
            {gitSync.latestCommit && (
              <p className="mt-1 text-[11px] text-zinc-600">
                {t('studio.github.latestCommit')}: {gitSync.latestCommit}
              </p>
            )}
          </div>

          {repoConnection.inspection && (
            <div className="rounded-lg bg-black/20 p-2 text-xs text-zinc-400">
              <p className="font-medium text-zinc-300">{t('studio.github.repoAnalysis')}</p>
              {repoConnection.inspection.framework && (
                <p className="mt-1">{t('studio.github.detectedFramework')}: {repoConnection.inspection.framework}</p>
              )}
              <p className="mt-1">{repoConnection.inspection.recommendedAction}</p>
            </div>
          )}

          {gitSync.unsyncedVersionIds.length > 0 && (
            <p className="text-xs text-orange-300">
              {t('studio.github.unsyncedCount', { count: gitSync.unsyncedVersionIds.length })}
            </p>
          )}

          {activeVersion && !activeVersion.syncedToGitHub && studio.buildMode === 'real_build' && (
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={onCreatePr}>{t('studio.drawer.createPr')}</Button>
              <Button size="sm" variant="secondary" onClick={onCommitMain}>{t('studio.github.commitToMain')}</Button>
            </div>
          )}

          {gitSync.openPrs.map((pr) => (
            <a key={pr.url} href={pr.url} target="_blank" rel="noreferrer" className="block text-xs text-exist-accent hover:underline">
              PR: {pr.title}
              <ExplainButton term="pullRequest" />
            </a>
          ))}

          <div className="flex flex-wrap gap-2 pt-1">
            {gitSync.repoUrl && (
              <a href={gitSync.repoUrl} target="_blank" rel="noreferrer" className="text-[11px] text-zinc-500 hover:text-white">
                {t('studio.github.viewRepo')}
              </a>
            )}
            <button type="button" onClick={onDisconnectRepo} className="text-[11px] text-zinc-600 hover:text-red-400">
              {t('studio.github.disconnectRepo')}
            </button>
          </div>
        </div>
      )}

      {isPreviewOnly(studio) && (
        <p className="text-xs leading-relaxed text-zinc-500">{t('studio.github.existOnlyCopy')}</p>
      )}
    </div>
  )
}
