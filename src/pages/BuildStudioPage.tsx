import { Link, useParams } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import type { Build } from '../types/build'
import { Logo } from '../components/brand/Logo'
import { StudioChatPanel } from '../components/studio/StudioChatPanel'
import { StudioPreviewFrame } from '../components/studio/StudioPreviewFrame'
import { StudioDrawer } from '../components/studio/StudioDrawer'
import { StudioHonestyBar } from '../components/studio/StudioHonestyBar'
import { StudioStatusBadge } from '../components/studio/StudioStatusBadge'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { useBuilds } from '../context/BuildsContext'
import { useBuildStudio } from '../hooks/useBuildStudio'
import { getPreviewSlug } from '../services/buildStudioService'
import { BuildStageBadge } from '../components/build/BuildStageBadge'
import { LanguageSelector } from '../components/ui/LanguageSelector'
import { useTranslation } from 'react-i18next'

function BuildStudioContent({ build }: { build: Build }) {
  const { t } = useTranslation()
  const {
    studio,
    activeVersion,
    thinking,
    busy,
    construction,
    launchScore,
    launchBlockers,
    sendCommand,
    applyProposal,
    cancelProposal,
    restoreVersionById,
    setDrawerTab,
    setPreviewRoute,
    setDeviceMode,
    updateEnvVar,
    markExternalDone,
    createGitHubPr,
    connectRepoMock,
    saveManualVersion,
    feedback,
    projectStats,
    projectFiles,
    exportProject,
  } = useBuildStudio(build)

  const [input, setInput] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [publishMock, setPublishMock] = useState(false)
  const prevVersionCount = useRef(studio.versions.length)

  useEffect(() => {
    if (studio.versions.length > prevVersionCount.current) {
      setRefreshKey((k) => k + 1)
    }
    prevVersionCount.current = studio.versions.length
  }, [studio.versions.length])

  const previewSlug = getPreviewSlug(build.name)
  const repoConnected = studio.gitSync.status !== 'no_repo'

  const handleSend = async () => {
    const cmd = input.trim()
    if (!cmd || busy) return
    setInput('')
    await sendCommand(cmd, { autoApply: true })
  }

  const handleQuickCommand = async (cmd: string) => {
    if (busy) return
    await sendCommand(cmd, { autoApply: true })
  }

  return (
    <div className="flex h-screen flex-col bg-exist-bg">
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-exist-border px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-4">
          <Link to="/" className="shrink-0 opacity-80 hover:opacity-100">
            <Logo />
          </Link>
          <div className="min-w-0 border-l border-exist-border pl-4">
            <h1 className="truncate text-sm font-medium text-white">{build.name}</h1>
            <div className="mt-0.5 flex flex-wrap items-center gap-2">
              <BuildStageBadge stage={build.workspace.stage} size="sm" />
              <StudioStatusBadge status={studio.status} />
              <span className="font-mono text-[10px] text-zinc-600">
                preview.exist.local/{previewSlug}
              </span>
              {projectStats.versionNumber > 0 && (
                <span className="text-[10px] text-zinc-500">
                  {t('studio.headerStats', {
                    version: projectStats.versionNumber,
                    files: projectStats.fileCount,
                    pages: projectStats.pageCount,
                  })}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {feedback && (
            <span className="max-w-xs truncate text-xs text-emerald-300" title={feedback}>
              {feedback}
            </span>
          )}
          <LanguageSelector compact />
          <Link to={`/app/builds/${build.id}`}>
            <Button variant="ghost" size="sm">{t('studio.backToWorkspace')}</Button>
          </Link>
          <Button variant="secondary" size="sm" onClick={() => saveManualVersion()}>
            {t('studio.saveVersion')}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setPublishMock(true)}>
            {t('studio.publishPreview')}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => exportProject()}>
            {t('studio.export')}
          </Button>
          <Button variant="ghost" size="sm" disabled title="Deploy coming soon">
            {t('studio.deployLater')}
          </Button>
        </div>
      </header>

      <StudioHonestyBar />

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div className="flex h-[45vh] w-full flex-col border-b border-exist-border lg:h-auto lg:w-[420px] lg:shrink-0 lg:border-b-0 lg:border-r">
          <StudioChatPanel
            messages={studio.messages}
            input={input}
            onInputChange={setInput}
            onSend={() => void handleSend()}
            thinking={thinking}
            busy={busy}
            construction={construction}
            pendingProposal={studio.pendingProposal}
            onApply={() => void applyProposal()}
            onCancel={cancelProposal}
            onQuickCommand={(cmd) => void handleQuickCommand(cmd)}
          />
        </div>

        <div className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1">
            <StudioPreviewFrame
              key={refreshKey}
              app={studio.appState}
              buildName={build.name}
              previewSlug={previewSlug}
              activeRoute={studio.previewRoute}
              deviceMode={studio.deviceMode}
              constructing={Boolean(construction?.active && (construction.phase === 'write' || construction.phase === 'preview' || construction.phase === 'version'))}
              constructionPhase={construction?.phase}
              constructionFileCount={construction?.fileCount}
              constructionVersion={construction?.versionNumber}
              onRouteChange={setPreviewRoute}
              onDeviceChange={setDeviceMode}
              onRefresh={() => setRefreshKey((k) => k + 1)}
            />
          </div>
          <StudioDrawer
            studio={studio}
            projectFiles={projectFiles}
            launchScore={launchScore}
            launchBlockers={launchBlockers}
            activeVersion={activeVersion}
            onTabChange={setDrawerTab}
            onRestoreVersion={restoreVersionById}
            onMarkExternalDone={markExternalDone}
            onUpdateEnvVar={updateEnvVar}
            onCreatePr={() => void createGitHubPr()}
            onConnectRepo={connectRepoMock}
            repoConnected={repoConnected}
          />
        </div>
      </div>

      <Modal open={publishMock} onClose={() => setPublishMock(false)} title={t('studio.publishTitle')}>
        <p className="text-sm text-zinc-400">
          {t('studio.publishSubtitle')}
        </p>
        <p className="mt-2 font-mono text-xs text-exist-accent">
          https://preview.exist.local/{previewSlug}
        </p>
        <Button className="mt-4 w-full" onClick={() => setPublishMock(false)}>{t('common.done')}</Button>
      </Modal>
    </div>
  )
}

export function BuildStudioPage() {
  const { t } = useTranslation()
  const { id } = useParams<{ id: string }>()
  const { getBuild } = useBuilds()
  const build = id ? getBuild(id) : undefined

  if (!build) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-exist-bg">
        <div className="text-center">
          <p className="text-exist-muted">{t('build.notFound')}</p>
          <Link to="/app/builds" className="mt-4 inline-block text-sm text-exist-accent">
            {t('build.backToBuildsLink')}
          </Link>
        </div>
      </div>
    )
  }

  return <BuildStudioContent build={build} />
}
