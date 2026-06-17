import { Link, useParams } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import type { Build } from '../types/build'
import { StudioChatSidebar } from '../components/studio/StudioChatSidebar'
import { StudioChatPanel } from '../components/studio/StudioChatPanel'
import { StudioPreviewFrame } from '../components/studio/StudioPreviewFrame'
import { StudioDrawer } from '../components/studio/StudioDrawer'
import { StudioHonestyBar } from '../components/studio/StudioHonestyBar'
import { StudioHeader } from '../components/studio/StudioHeader'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { useBuilds } from '../context/BuildsContext'
import { useBuildStudio } from '../hooks/useBuildStudio'
import { getPreviewSlug } from '../services/buildStudioService'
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
    stopConstruction,
    rollbackMessage,
    newChat,
    switchChat,
    deleteChat,
  } = useBuildStudio(build)

  const [input, setInput] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [publishMock, setPublishMock] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const prevVersionCount = useRef(studio.versions.length)

  useEffect(() => {
    if (studio.versions.length > prevVersionCount.current) {
      setRefreshKey((k) => k + 1)
    }
    prevVersionCount.current = studio.versions.length
  }, [studio.versions.length])

  useEffect(() => {
    setInput('')
  }, [studio.activeChatId])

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
    <div className="exist-studio-bg flex h-screen flex-col overflow-hidden">
      <StudioHeader
        build={build}
        status={studio.status}
        launchScore={launchScore}
        versionNumber={projectStats.versionNumber}
        pageCount={projectStats.pageCount}
        feedback={feedback}
        onSave={() => saveManualVersion()}
        onPublish={() => setPublishMock(true)}
        onExport={() => exportProject()}
      />

      <StudioHonestyBar />

      <div className="flex min-h-0 flex-1 flex-col gap-3 p-3 lg:flex-row lg:gap-4 lg:p-4">
        {/* Chat column */}
        <div className="flex h-[42vh] min-h-[280px] w-full shrink-0 flex-col lg:h-auto lg:w-[min(440px,34vw)] xl:w-[min(480px,32vw)]">
          <div className="exist-studio-panel flex h-full min-h-0 overflow-hidden">
            <StudioChatSidebar
              threads={studio.chatThreads}
              activeChatId={studio.activeChatId}
              open={historyOpen}
              onClose={() => setHistoryOpen(false)}
              onNewChat={() => newChat()}
              onSelectChat={switchChat}
              onDeleteChat={deleteChat}
            />
            <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
              <StudioChatPanel
                messages={studio.messages}
                input={input}
                onInputChange={setInput}
                onSend={() => void handleSend()}
                onStop={stopConstruction}
                onOpenHistory={() => setHistoryOpen(true)}
                thinking={thinking}
                busy={busy}
                construction={construction}
                pendingProposal={studio.pendingProposal}
                onApply={() => void applyProposal()}
                onCancel={cancelProposal}
                onQuickCommand={(cmd) => void handleQuickCommand(cmd)}
                onRollback={rollbackMessage}
              />
            </div>
          </div>
        </div>

        {/* Preview + drawer column */}
        <div className="flex min-h-0 flex-1 flex-col gap-3">
          <div className="exist-studio-preview-shell relative min-h-0 flex-1">
            <StudioPreviewFrame
              key={refreshKey}
              app={studio.appState}
              buildName={build.name}
              previewSlug={previewSlug}
              activeRoute={studio.previewRoute}
              deviceMode={studio.deviceMode}
              constructing={Boolean(
                construction?.active &&
                  (construction.phase === 'write' ||
                    construction.phase === 'preview' ||
                    construction.phase === 'version'),
              )}
              constructionPhase={construction?.phase}
              constructionFileCount={construction?.fileCount}
              constructionVersion={construction?.versionNumber}
              onRouteChange={setPreviewRoute}
              onDeviceChange={setDeviceMode}
              onRefresh={() => setRefreshKey((k) => k + 1)}
            />
          </div>

          <div className="exist-studio-panel max-h-[38vh] shrink-0 overflow-hidden lg:max-h-[280px]">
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
      </div>

      <Modal open={publishMock} onClose={() => setPublishMock(false)} title={t('studio.publishTitle')}>
        <p className="text-sm leading-relaxed text-zinc-400">{t('studio.publishSubtitle')}</p>
        <div className="mt-4 rounded-xl border border-exist-accent/20 bg-exist-accent/5 px-4 py-3 text-center text-sm text-exist-accent">
          {build.name}
        </div>
        <Button className="mt-4 w-full" onClick={() => setPublishMock(false)}>
          {t('common.done')}
        </Button>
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
      <div className="exist-studio-bg flex min-h-screen items-center justify-center">
        <div className="exist-studio-panel px-8 py-10 text-center">
          <p className="text-exist-muted">{t('build.notFound')}</p>
          <Link to="/app/builds" className="mt-4 inline-block text-sm text-exist-accent hover:underline">
            {t('build.backToBuildsLink')}
          </Link>
        </div>
      </div>
    )
  }

  return <BuildStudioContent build={build} />
}
