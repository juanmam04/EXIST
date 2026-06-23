import { Link, useParams } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import type { Build } from '../types/build'
import { STUDIO_CAPABILITIES } from '../lib/studioConfig'
import { StudioChatSidebar } from '../components/studio/StudioChatSidebar'
import { BuildActivityPanel } from '../components/studio/BuildActivityPanel'
import { StudioChatPanel } from '../components/studio/StudioChatPanel'
import { StudioLivePreview } from '../components/studio/StudioLivePreview'
import { StudioPreviewSplit } from '../components/studio/StudioPreviewSplit'
import { StudioDrawer } from '../components/studio/StudioDrawer'
import { StudioHonestyBar } from '../components/studio/StudioHonestyBar'
import { StudioHeader } from '../components/studio/StudioHeader'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { useBuilds } from '../context/BuildsContext'
import { useBuildStudio } from '../hooks/useBuildStudio'
import { GitHubSetupModal } from '../components/studio/GitHubSetupModal'
import { SaveChangesModal } from '../components/studio/SaveChangesModal'
import { PreviewOnlyBadge } from '../components/studio/PreviewOnlyBadge'
import { isRepoConnected } from '../lib/githubStudioState'
import { requiresGitHubForDeploy } from '../lib/githubRequirements'
import { isConfirmApplyCommand } from '../lib/conversationThread'
import type { StudioChatImage } from '../types/studio'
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
    modifyProposal,
    cancelProposal,
    restoreVersionById,
    restoreCloudSnapshotByVersionId,
    setDrawerTab,
    setDeviceMode,
    updateEnvVar,
    markExternalDone,
    createGitHubPr,
    handleConnectGitHub,
    handleRefreshGitHub,
    handlePreviewOnly,
    handleCreateRepo,
    handleConnectExistingRepo,
    handleSaveToGitHubChoice,
    commitVersionToMainHandler,
    openGitHubSetup,
    disconnectRepo,
    disconnectGitHubAccount,
    githubBusy,
    githubSetupOpen,
    setGithubSetupOpen,
    saveChangesOpen,
    setSaveChangesOpen,
    pendingSaveVersionId,
    saveManualVersion,
    feedback,
    projectStats,
    projectFiles,
    lastFileDiffs,
    previewLogs,
    deploying,
    exportProject,
    saveProjectFile,
    deployProject,
    stopConstruction,
    rollbackMessage,
    newChat,
    switchChat,
    deleteChat,
    activeBuildActivity,
    activityOpen,
    setActivityOpen,
    reportPreviewError,
    clearPreviewError,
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

  const handlePublish = () => {
    if (STUDIO_CAPABILITIES.realDeploy) return
    if (requiresGitHubForDeploy() && !isRepoConnected(studio)) {
      setGithubSetupOpen(true)
      return
    }
    setPublishMock(true)
  }

  const handleDeploy = () => {
    if (requiresGitHubForDeploy() && !isRepoConnected(studio)) {
      setGithubSetupOpen(true)
      return
    }
    void deployProject()
  }

  const deployUrl = studio.gitSync.deployPreviewUrl

  const handleSend = async (attachments?: StudioChatImage[]) => {
    const cmd = input.trim()
    if (!cmd && !attachments?.length) return
    if (studio.pendingProposal && cmd && isConfirmApplyCommand(cmd)) {
      setInput('')
      if (busy) stopConstruction()
      await applyProposal(studio.pendingProposal, { force: true })
      return
    }
    if (busy) return
    setInput('')
    await sendCommand(cmd, { autoApply: true, images: attachments })
  }

  const handleQuickCommand = async (cmd: string) => {
    if (studio.pendingProposal && isConfirmApplyCommand(cmd)) {
      if (busy) stopConstruction()
      await applyProposal(studio.pendingProposal, { force: true })
      return
    }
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
        realDeploy={STUDIO_CAPABILITIES.realDeploy}
        deploying={deploying}
        deployUrl={deployUrl}
        onSave={() => saveManualVersion()}
        onPublish={handlePublish}
        onDeploy={handleDeploy}
        onExport={() => exportProject()}
      />

      <StudioHonestyBar />
      <div className="flex items-center gap-2 px-4 pt-2 lg:px-4">
        <PreviewOnlyBadge studio={studio} />
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-3 p-3 lg:flex-row lg:gap-4 lg:p-4">
        {/* Chat column */}
        <div className="flex h-[42vh] min-h-[280px] w-full shrink-0 flex-col lg:h-auto lg:w-[min(400px,30vw)] xl:w-[min(440px,28vw)]">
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
                onSend={(attachments) => void handleSend(attachments)}
                onStop={stopConstruction}
                onOpenHistory={() => setHistoryOpen(true)}
                onNewChat={() => newChat()}
                headerActions={
                  <BuildActivityPanel
                    activity={activeBuildActivity}
                    open={activityOpen}
                    onToggle={() => setActivityOpen((v) => !v)}
                    onClose={() => setActivityOpen(false)}
                  />
                }
                thinking={thinking}
                busy={busy}
                construction={construction}
                pendingProposal={studio.pendingProposal}
                onApply={() => void applyProposal()}
                onModify={() => {
                  const cmd = modifyProposal()
                  if (cmd) setInput(cmd)
                }}
                onCancel={cancelProposal}
                onQuickCommand={(cmd) => void handleQuickCommand(cmd)}
                onRollback={rollbackMessage}
              />
            </div>
          </div>
        </div>

        {/* Preview + drawer column */}
        <div className="flex min-h-0 flex-1 flex-col">
          <StudioPreviewSplit
            preview={
              <div className="exist-studio-preview-shell relative flex h-full min-h-0 flex-col overflow-hidden">
                <StudioLivePreview
                  key={refreshKey}
                  build={build}
                  syncKey={refreshKey}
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
                  onDeviceChange={setDeviceMode}
                  onRefresh={() => setRefreshKey((k) => k + 1)}
                  onPreviewError={reportPreviewError}
                  onPreviewOk={clearPreviewError}
                />
              </div>
            }
            drawer={
              <StudioDrawer
                studio={studio}
                projectFiles={projectFiles}
                lastFileDiffs={lastFileDiffs}
                previewLogs={previewLogs}
                launchScore={launchScore}
                launchBlockers={launchBlockers}
                activeVersion={activeVersion}
                onSaveFile={saveProjectFile}
                onTabChange={setDrawerTab}
                onRestoreVersion={restoreVersionById}
                onRestoreCloudSnapshot={(id) => void restoreCloudSnapshotByVersionId(id)}
                onMarkExternalDone={markExternalDone}
                onUpdateEnvVar={updateEnvVar}
                onCreatePr={() => void createGitHubPr()}
                onConnectGitHub={() => void handleConnectGitHub()}
                onRefreshGitHub={() => void handleRefreshGitHub()}
                onDisconnectGitHub={() => void disconnectGitHubAccount()}
                onCreateRepo={() => openGitHubSetup()}
                onUseExistingRepo={() => openGitHubSetup()}
                onCommitMain={() => void commitVersionToMainHandler()}
                onDisconnectRepo={disconnectRepo}
                githubBusy={githubBusy}
              />
            }
          />
        </div>
      </div>

      <GitHubSetupModal
        open={githubSetupOpen}
        buildName={build.name}
        studio={studio}
        busy={githubBusy}
        onClose={() => setGithubSetupOpen(false)}
        onConnectGitHub={handleConnectGitHub}
        onPreviewOnly={handlePreviewOnly}
        onCreateRepo={handleCreateRepo}
        onConnectExisting={handleConnectExistingRepo}
      />

      <SaveChangesModal
        open={saveChangesOpen}
        versionNumber={studio.versions.find((v) => v.id === pendingSaveVersionId)?.number}
        isMock={studio.githubConnection.isMock}
        busy={githubBusy}
        onClose={() => setSaveChangesOpen(false)}
        onChoose={(opt) => void handleSaveToGitHubChoice(opt)}
      />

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
