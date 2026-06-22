import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { STUDIO_CONSTRUCTION_STEP_MS, STUDIO_RUN_TIMEOUT_MS, STUDIO_CAPABILITIES } from '../lib/studioConfig'
import { createStudioRunControl, StudioRunCancelled } from '../lib/studioRunControl'
import {
  deleteStudioChat,
  newStudioChat,
  normalizeStudioChats,
  switchStudioChat,
} from '../lib/studioChatThreads'
import type { Build } from '../types/build'
import { useBuilds } from '../context/BuildsContext'
import type {
  BuildActivity,
  StudioActivity,
  StudioConstructionPhase,
  StudioConstructionState,
  StudioDrawerTab,
  StudioMessage,
  StudioIntent,
  StudioProposal,
  StudioState,
  StudioPreviewError,
} from '../types/studio'
import {
  buildContextFromBuild,
  calculateLaunchReadiness,
  createVersion,
  getLaunchBlockers,
  getLaunchScore,
  migrateStudioState,
  restoreVersion,
} from '../services/buildStudioService'
import {
  advanceBuildActivity,
  cancelBuildActivity,
  completeBuildActivityStep,
  createBuildActivity,
  finishBuildActivity,
  failApplyTransactionActivity,
  pauseBuildActivityForApproval,
  planActivityDescriptions,
} from '../services/buildStudio/buildActivity'
import { resolveConversationThread } from '../lib/conversationThread'
import { buildAppliedResult, formatSimpleAppliedMessage } from '../services/buildStudio/appliedResponse'
import {
  buildChallengeLastApplyResponse,
  buildSummarizeThreadResponse,
} from '../services/buildStudio/conversationThreadResponses'
import {
  activityStepsToWorkingSteps,
  buildNextActions,
  buildUnderstandingLine,
  defaultWorkingSteps,
  enrichProposalForAgent,
  outcomeToMessageType,
} from '../services/buildStudio/agentFlow'
import { technicalDetailLines } from '../lib/studioSurfaceCopy'
import {
  applyBuildPlan,
  createEngineVersionMeta,
  ensureProjectFiles,
  getEngineLaunchBlockers,
  handleBuildPrompt,
  planToProposal,
  prepareGitChangeSet,
} from '../services/buildEngine/buildEngine'
import {
  buildTransactionMessageResult,
  captureTransactionSnapshot,
  completeApplyTransaction,
  createBuildTransaction,
  honestNoOpMessage,
} from '../services/buildEngine/buildTransaction'
import { createBuildPlan } from '../services/buildEngine/buildPlans'
import type { BuildPlan } from '../services/buildEngine/types'
import * as projectFiles from '../services/projectFiles/projectFileService'
import { refreshPreviewFromFiles } from '../services/preview/previewRuntime'
import {
  branchNameFromCommand,
  createPullRequest,
  markVersionSynced,
} from '../services/gitSyncService'
import {
  connectGitHub,
  disconnectGitHub,
  defaultGitHubConnection,
  connectExistingRepo,
  createAndConnectRepo,
  createPrFromVersion,
  commitVersionToMain,
  fetchGitHubConnection,
  consumeGitHubOAuthPendingUserId,
  setGitHubUserIdProvider,
} from '../services/github'
import { fetchGitHubStatus } from '../services/github/githubApiClient'
import { needsGitHubGate, requiresGitHubForExport } from '../lib/githubRequirements'
import {
  gitSyncAfterApply,
  isRealBuild,
  studioAfterGitHubConnect,
  studioAfterGitHubDisconnect,
  studioAfterPreviewOnly,
  studioAfterRepoConnect,
  versionAfterCommit,
  versionAfterPr,
  versionPreviewOnly,
} from '../lib/githubStudioState'
import type { SaveToGitHubOption } from '../types/github'
import { downloadProjectExport } from '../services/projectFiles/exportProject'
import { previewRouteAfterPlan } from '../lib/resolvePreviewTargetScreen'
import { runStudioAgentSmart, latestAgentJobStepLabel } from '../services/studioAgentJobApi'
import { runStudioChatApi } from '../services/studioChatApi'
import { defaultImageCommand, isUnstyledDesignComplaint, prepareStudioImagesForApi } from '../lib/studioChatImages'
import type { StudioChatImage } from '../types/studio'
import { buildLocalStyleRepairPlan } from '../services/buildEngine/agentDesignRepair'
import { prepareFilesForAgent } from '../services/studioAgentPayload'
import { buildPlanFromAgentResponse } from '../services/buildEngine/studioAgentPlan'
import {
  classifyStudioInput,
  conversationalOutcomeToEngine,
  instantChatResponse,
  isInstantChatMessage,
  isLaunchReadOnlyQuery,
  isStudioChatQuestion,
  looksLikeBuildRequest,
  resolveConversationalResponse,
  shouldInvokeBuildAgent,
} from '../services/buildStudio/studioMessageRouter'
import { handleStudioMessage } from '../services/buildStudio/handleStudioMessage'
import type { EnginePromptResult } from '../services/buildEngine/types'
import type { FileOperation } from '../services/buildEngine/types'
import {
  fetchCloudFiles,
  hydrateProjectFilesFromCloud,
  syncProjectFilesToCloud,
} from '../services/projectFiles/projectFileCloud'
import { deployBuildToVercel, fetchPreviewLogs } from '../services/studioDeployApi'

function uid(): string {
  return crypto.randomUUID()
}

function stampChanges(
  changes: StudioState['lastChanges'],
  versionId: string,
): StudioState['lastChanges'] {
  const at = new Date().toISOString()
  return changes.map((c) => ({ ...c, versionId, createdAt: at }))
}

function logActivity(
  partial: Omit<StudioActivity, 'id' | 'timestamp'>,
): StudioActivity {
  return { id: uid(), timestamp: new Date().toISOString(), ...partial }
}

async function constructionPause(
  pause: (ms: number, id: number) => Promise<void>,
  runId: number,
  ms = STUDIO_CONSTRUCTION_STEP_MS,
): Promise<void> {
  await pause(ms, runId)
}

class StudioRunTimeout extends Error {
  override name = 'StudioRunTimeout'
}

async function withStudioTimeout<T>(promise: Promise<T>, ms = STUDIO_RUN_TIMEOUT_MS): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new StudioRunTimeout()), ms)
      }),
    ])
  } finally {
    if (timer) clearTimeout(timer)
  }
}

export function useBuildStudio(build: Build) {
  const { updateBuild } = useBuilds()
  const [thinking, setThinking] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [construction, setConstruction] = useState<StudioConstructionState | null>(null)
  const [liveActivity, setLiveActivity] = useState<BuildActivity | null>(null)
  const [activityOpen, setActivityOpen] = useState(false)
  const pendingPlansRef = useRef<Map<string, BuildPlan>>(new Map())
  const pendingCommandRef = useRef<string | null>(null)
  const runControlRef = useRef(createStudioRunControl())
  const [githubSetupOpen, setGithubSetupOpen] = useState(false)
  const [saveChangesOpen, setSaveChangesOpen] = useState(false)
  const [pendingSaveVersionId, setPendingSaveVersionId] = useState<string | null>(null)
  const [githubBusy, setGithubBusy] = useState(false)
  const [filesVersion, setFilesVersion] = useState(0)
  const [lastFileDiffs, setLastFileDiffs] = useState<FileOperation[]>([])
  const [previewLogs, setPreviewLogs] = useState<string[]>([])
  const [deploying, setDeploying] = useState(false)

  const studio = useMemo(
    () => migrateStudioState(build.workspace.studio, build),
    [build.workspace.studio, build],
  )

  const ctx = useMemo(() => buildContextFromBuild(build), [build])
  const locale = useMemo(
    () => (ctx.language?.toLowerCase().startsWith('span') ? 'es' : 'en') as 'es' | 'en',
    [ctx.language],
  )

  useEffect(() => {
    setGitHubUserIdProvider(() => build.userId)
  }, [build.userId])

  const persist = useCallback(
    (updater: StudioState | ((prev: StudioState) => StudioState)) => {
      updateBuild(build.id, (b) => {
        const prev = migrateStudioState(b.workspace.studio, b)
        const raw = typeof updater === 'function' ? updater(prev) : updater
        const next = normalizeStudioChats(raw, locale)
        return {
          ...b,
          workspace: { ...b.workspace, studio: next },
          updatedAt: new Date().toISOString(),
        }
      })
    },
    [build, locale, updateBuild],
  )

  const syncGitHubFromServer = useCallback(
    async (options?: { openSetup?: boolean; strict?: boolean }) => {
      const userId = build.userId?.trim()
      if (!userId) {
        setFeedback(
          locale === 'es'
            ? 'Iniciá sesión en EXIST antes de conectar GitHub.'
            : 'Sign in to EXIST before connecting GitHub.',
        )
        return null
      }
      setGithubBusy(true)
      try {
        const connection = await fetchGitHubConnection(userId, { strict: options?.strict })
        if (!connection.connected) {
          setFeedback(
            locale === 'es'
              ? 'No hay conexión activa con GitHub en el servidor. Volvé a vincular tu cuenta.'
              : 'No active GitHub connection on the server. Link your account again.',
          )
          return null
        }
        persist((prev) => ({ ...prev, ...studioAfterGitHubConnect(connection) }))
        if (options?.openSetup) setGithubSetupOpen(true)
        setFeedback(
          locale === 'es'
            ? `GitHub conectado como @${connection.githubUser ?? 'usuario'}.`
            : `GitHub connected as @${connection.githubUser ?? 'user'}.`,
        )
        return connection
      } catch (e) {
        const msg = e instanceof Error ? e.message : ''
        setFeedback(
          locale === 'es'
            ? msg
              ? `No pude leer GitHub: ${msg}`
              : 'No pude leer la conexión de GitHub.'
            : msg
              ? `Could not read GitHub: ${msg}`
              : 'Could not read GitHub connection.',
        )
        return null
      } finally {
        setGithubBusy(false)
      }
    },
    [build.userId, locale, persist],
  )

  /** Sync GitHub from server when studio opens or local state is disconnected. */
  useEffect(() => {
    if (!STUDIO_CAPABILITIES.realGitHub) return
    const userId = build.userId?.trim()
    if (!userId) return
    if (studio.githubConnection.connected && !studio.githubConnection.isMock) return

    void fetchGitHubConnection(userId).then((connection) => {
      if (!connection.connected) return
      persist((prev) => {
        if (prev.githubConnection.connected && !prev.githubConnection.isMock) return prev
        return { ...prev, ...studioAfterGitHubConnect(connection) }
      })
    })
  }, [
    build.userId,
    persist,
    studio.githubConnection.connected,
    studio.githubConnection.isMock,
  ])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const githubResult = params.get('github')
    if (!githubResult) return

    const cleanUrl = () => {
      params.delete('github')
      params.delete('reason')
      const next = `${window.location.pathname}${params.toString() ? `?${params}` : ''}`
      window.history.replaceState({}, '', next)
    }

    const resolveOAuthUserId = (): string => {
      return consumeGitHubOAuthPendingUserId() ?? build.userId?.trim() ?? ''
    }

    if (githubResult === 'connected') {
      const userId = resolveOAuthUserId()
      if (!userId) return

      void fetchGitHubConnection(userId, { strict: true })
        .then((connection) => {
          if (!connection.connected) {
            setFeedback(
              locale === 'es'
                ? 'GitHub autorizó pero no guardó la conexión. Configurá DATABASE_URL en Vercel.'
                : 'GitHub authorized but the connection was not saved. Set DATABASE_URL on Vercel.',
            )
            cleanUrl()
            return
          }
          persist((prev) => ({ ...prev, ...studioAfterGitHubConnect(connection) }))
          setGithubSetupOpen(true)
          setFeedback(
            locale === 'es'
              ? `GitHub conectado como @${connection.githubUser ?? 'usuario'}.`
              : `GitHub connected as @${connection.githubUser ?? 'user'}.`,
          )
          cleanUrl()
        })
        .catch((e: unknown) => {
          const msg = e instanceof Error ? e.message : ''
          setFeedback(
            locale === 'es'
              ? msg
                ? `No pude leer la conexión de GitHub: ${msg}`
                : 'Volviste de GitHub pero no pude leer la conexión.'
              : msg
                ? `Could not read GitHub connection: ${msg}`
                : 'Returned from GitHub but could not read the connection.',
          )
          cleanUrl()
        })
      return
    }

    if (githubResult === 'error') {
      const reason = params.get('reason')
      setFeedback(
        reason
          ? `GitHub: ${decodeURIComponent(reason)}`
          : locale === 'es'
            ? 'No se pudo conectar GitHub.'
            : 'Could not connect GitHub.',
      )
      cleanUrl()
    }
  }, [build.userId, locale, persist])

  const resolvePlan = useCallback(
    (proposal: StudioProposal): BuildPlan | null => {
      if (proposal.enginePlanId) {
        const cached = pendingPlansRef.current.get(proposal.enginePlanId)
        if (cached) return cached
      }
      if (!proposal.intent || proposal.intent === 'unknown') return null
      return createBuildPlan(
        build.id,
        proposal.intent,
        proposal.command,
        ctx,
        proposal.language,
        {
          ...(proposal.accentColor ? { accentColor: proposal.accentColor } : {}),
          ...(proposal.backgroundColor ? { backgroundColor: proposal.backgroundColor } : {}),
          ...(proposal.screen ? { screen: proposal.screen } : {}),
          previewRoute: studio.previewRoute,
          pageIds: studio.appState.pages.map((p) => p.id),
        },
      )
    },
    [build.id, ctx, studio.appState.pages, studio.previewRoute],
  )

  const activeVersion = studio.versions.find((v) => v.id === studio.activeVersionId) ?? studio.versions[0]
  const launchScore = getLaunchScore(studio.launchReadiness)
  const launchBlockers = getLaunchBlockers(studio.launchReadiness)
  const busy = thinking || studio.status === 'applying' || Boolean(construction?.active)

  const projectFilesList = useMemo(
    () => projectFiles.listFiles(build.id),
    [build.id, studio.versions.length, studio.activeVersionId, filesVersion],
  )

  useEffect(() => {
    if (!build.userId) return
    void hydrateProjectFilesFromCloud(build.id, build.userId).then((hydrated) => {
      if (hydrated) setFilesVersion((v) => v + 1)
    })
  }, [build.id, build.userId])

  useEffect(() => {
    const id = window.setInterval(() => {
      void fetchPreviewLogs(build.id).then(setPreviewLogs)
    }, 2500)
    return () => window.clearInterval(id)
  }, [build.id])

  const projectStats = useMemo(
    () => ({
      fileCount: projectFilesList.length,
      pageCount: studio.appState.pages?.length ?? 0,
      versionNumber: activeVersion?.number ?? 0,
    }),
    [activeVersion?.number, projectFilesList.length, studio.appState.pages?.length],
  )

  useEffect(() => {
    if (!feedback) return
    const timer = setTimeout(() => setFeedback(null), 8000)
    return () => clearTimeout(timer)
  }, [feedback])

  const setConstructionPhase = useCallback(
    (phase: StudioConstructionPhase, extra?: Pick<StudioConstructionState, 'fileCount' | 'versionNumber'>) => {
      setConstruction({ active: true, phase, ...extra })
    },
    [],
  )

  const clearConstruction = useCallback(() => {
    setConstruction(null)
  }, [])

  const persistActivity = useCallback(
    (activity: BuildActivity | null) => {
      setLiveActivity(activity)
      if (!activity) return
      persist((prev) => ({
        ...prev,
        buildActivities: [activity, ...prev.buildActivities.filter((a) => a.id !== activity.id)].slice(0, 20),
        activeBuildActivityId: activity.id,
      }))
    },
    [persist],
  )

  const stopConstruction = useCallback(() => {
    runControlRef.current.cancel()
    clearConstruction()
    setThinking(false)
    const lang = ctx.language?.toLowerCase().startsWith('span') ? 'es' : 'en'
    const cancelledText = lang === 'es' ? 'Frené la construcción.' : 'Stopped building.'
    if (liveActivity?.status === 'running') {
      persistActivity(cancelBuildActivity(liveActivity, lang, 'user_stop'))
    }
    persist((prev) => {
      const hadRunning = prev.messages.some((m) => m.status === 'running')
      const updated = prev.messages.map((m) =>
        m.status === 'running'
          ? { ...m, status: 'cancelled' as const, content: cancelledText }
          : m,
      )
      return {
        ...prev,
        status: 'ready',
        pendingProposal: undefined,
        messages: hadRunning
          ? updated
          : [
              ...updated,
              {
                id: uid(),
                role: 'exist' as const,
                content: cancelledText,
                outcome: 'info' as const,
                status: 'cancelled' as const,
                createdAt: new Date().toISOString(),
              },
            ],
      }
    })
  }, [clearConstruction, ctx.language, liveActivity, persist, persistActivity])

  const activeBuildActivity =
    liveActivity ??
    studio.buildActivities.find((a) => a.id === studio.activeBuildActivityId) ??
    studio.buildActivities[0]

  const applyPlanWithProgress = useCallback(
    async (
      p: StudioProposal,
      plan: BuildPlan,
      opts: { existMessageId: string; runId: number; rollbackVersionId: string; activity?: BuildActivity },
    ): Promise<boolean> => {
      const { existMessageId, runId, rollbackVersionId, activity: startActivity } = opts
      const pause = runControlRef.current.pause.bind(runControlRef.current)
      const lang = p.language

      const syncWorkingMessage = (activity: BuildActivity | null | undefined) => {
        if (!activity) return
        const workingSteps = activityStepsToWorkingSteps(activity.steps)
        persist((prev) => ({
          ...prev,
          messages: prev.messages.map((m) =>
            m.id === existMessageId
              ? {
                  ...m,
                  messageType: 'assistant_working' as const,
                  workingSteps,
                  status: 'running' as const,
                  content:
                    lang === 'es'
                      ? 'Trabajando en tu pedido…'
                      : 'Working on your request…',
                }
              : m,
          ),
        }))
      }

      let activity: BuildActivity | null | undefined = startActivity ?? liveActivity

      try {
        setThinking(true)
        if (activity) {
          syncWorkingMessage(activity)
          const { plan: planDesc } = planActivityDescriptions(plan, ctx, lang)
          activity = completeBuildActivityStep(activity, 'context', lang === 'es' ? 'Contexto del producto leído.' : 'Product context loaded.')
          activity = completeBuildActivityStep(activity, 'plan', planDesc)
          setLiveActivity(activity)
          syncWorkingMessage(activity)
          persistActivity(activity)
        }

        setConstructionPhase('write', { fileCount: plan.fileOperations.length })
        persist((prev) => ({ ...prev, status: 'applying' }))
        await constructionPause(pause, runId)

        if (activity) {
          const { apply: applyDesc } = planActivityDescriptions(plan, ctx, lang)
          activity = advanceBuildActivity(activity, 'apply', applyDesc)
          setLiveActivity(activity)
          syncWorkingMessage(activity)
        }

        let versionNumber = 1
        let snapshotStudio = studio
        persist((prev) => {
          versionNumber = (prev.versions[0]?.number ?? 0) + 1
          snapshotStudio = prev
          return prev
        })

        const versionId = crypto.randomUUID()
        const beforeSnapshot = captureTransactionSnapshot({
          buildId: build.id,
          appState: snapshotStudio.appState,
          previewRoute: snapshotStudio.previewRoute,
          envVars: snapshotStudio.envVars,
          externalSetup: snapshotStudio.externalSetup,
          launchReadiness: snapshotStudio.launchReadiness,
          versionCount: snapshotStudio.versions.length,
        })
        const transaction = createBuildTransaction({
          buildId: build.id,
          userCommand: p.command,
          intent: plan.intent,
          target: plan.screen,
          beforeSnapshot,
        })

        setConstructionPhase('write', { fileCount: plan.fileOperations.length })
        const result = applyBuildPlan(build.id, plan, ctx, versionId)
        void syncProjectFilesToCloud(build.id, build.userId, plan.title, plan.command, versionId)
        setLastFileDiffs(plan.fileOperations)
        setFilesVersion((v) => v + 1)
        const nextPreviewRoute = previewRouteAfterPlan(plan, snapshotStudio.previewRoute)

        const afterSnapshot = captureTransactionSnapshot({
          buildId: build.id,
          appState: result.appState,
          previewRoute: nextPreviewRoute,
          envVars: result.envVars,
          externalSetup: result.externalSetup,
          launchReadiness: calculateLaunchReadiness(result.appState, result.envVars, result.externalSetup),
          versionCount: snapshotStudio.versions.length,
        })

        const txOutcome = completeApplyTransaction({
          transaction,
          plan,
          applyResult: result,
          afterSnapshot,
          versionId,
        })

        if (!txOutcome.transaction.verification?.hasRealEffect) {
          clearConstruction()
          setThinking(false)
          const noOpResult = buildTransactionMessageResult({
            tx: txOutcome.transaction,
            plan,
            lang,
            gitConnected: snapshotStudio.githubConnection.connected,
          })
          if (activity) {
            persistActivity(
              failApplyTransactionActivity(activity, lang),
            )
          }
          persist((prev) => ({
            ...prev,
            status: 'ready',
            appState: txOutcome.appState,
            messages: prev.messages.map((m) =>
              m.id === existMessageId
                ? {
                    ...m,
                    content: honestNoOpMessage(lang, txOutcome.transaction.verification?.reasonIfNoEffect),
                    result: noOpResult,
                    status: 'completed' as const,
                    outcome: 'failed_to_apply' as const,
                    messageType: 'assistant_error' as const,
                    workingSteps: activity ? activityStepsToWorkingSteps(activity.steps) : m.workingSteps,
                    suggestions: noOpResult.transaction?.suggestedCommands,
                  }
                : m,
            ),
            pendingProposal: undefined,
            activityLog: [
              logActivity({
                userPrompt: p.command,
                proposedChanges: p.proposedChanges,
                appliedChanges: [],
                externalRequirementsAdded: [],
                status: 'cancelled',
              }),
              ...prev.activityLog,
            ].slice(0, 50),
          }))
          return false
        }

        if (activity) {
          activity = completeBuildActivityStep(
            activity,
            'apply',
            lang === 'es' ? 'Cambios aplicados en archivos y estado.' : 'Applied file and state updates.',
            technicalDetailLines(txOutcome.transaction.changedFiles, lang).join('\n'),
          )
          syncWorkingMessage(activity)
        }

        setConstructionPhase('preview', { fileCount: txOutcome.transaction.changedFiles.length })
        await constructionPause(pause, runId)

        if (activity) {
          activity = completeBuildActivityStep(
            activity,
            'preview',
            lang === 'es' ? 'Preview verificada: cambió.' : 'Preview verified: changed.',
          )
          setLiveActivity(activity)
          syncWorkingMessage(activity)
        }

        const meta = createEngineVersionMeta(plan, result, versionNumber)
        const changes = stampChanges(meta.changes, versionId)

        const version = {
          ...createVersion(p.command, result.appState, changes, build.name, versionNumber),
          id: versionId,
          changes,
          fileSnapshotId: meta.fileSnapshotId,
          changedFiles: meta.changedFiles,
          intent: plan.intent as StudioProposal['intent'],
          summary: meta.summary,
          githubStatus:
            studio.buildMode === 'real_build'
              ? ('unsynced_changes' as const)
              : ('preview_only_changes' as const),
          repoUrl: studio.repoConnection?.repo.url,
        }

        setConstructionPhase('version', { fileCount: result.changedFiles.length, versionNumber })
        await constructionPause(pause, runId)

        pendingPlansRef.current.delete(plan.id)
        const appliedResult = buildAppliedResult(plan, ctx, versionNumber, txOutcome.transaction.changedFiles, lang)
        const summaryText = formatSimpleAppliedMessage(appliedResult)
        const messageResult = buildTransactionMessageResult({
          tx: txOutcome.transaction,
          plan,
          lang,
          gitConnected: snapshotStudio.githubConnection.connected,
          appliedSummary: appliedResult.summary,
          changeBullets: appliedResult.changeBullets,
          versionNumber,
        })
        let shouldOpenSaveModal = false

        const nextActions = buildNextActions(plan, lang, snapshotStudio.githubConnection.connected)

        if (activity) {
          activity = completeBuildActivityStep(
            activity,
            'version',
            lang === 'es' ? `Versión v${versionNumber} creada.` : `Version v${versionNumber} created.`,
          )
          activity = completeBuildActivityStep(
            activity,
            'launch',
            lang === 'es'
              ? 'GitHub marcado como sin sincronizar.'
              : 'GitHub marked as unsynced.',
          )
          activity = finishBuildActivity(activity, {
            versionId,
            relatedChanges: changes,
            advancedDetails: technicalDetailLines(txOutcome.transaction.changedFiles, lang),
          })
          setLiveActivity(activity)
          persistActivity(activity)
        }

        persist((prev) => {
        if (prev.buildMode === 'real_build' && prev.repoConnection) {
          shouldOpenSaveModal = true
        }
        const envVars = result.envVars.map((v) => {
          const old = prev.envVars.find((e) => e.id === v.id)
          return old?.value ? { ...v, value: old.value, status: old.status } : v
        })
        const externalSetup = result.externalSetup.map((e) => {
          const old = prev.externalSetup.find((x) => x.id === e.id)
          return old?.status === 'done' ? { ...e, status: 'done' as const } : e
        })
        const launchReadiness = calculateLaunchReadiness(txOutcome.appState, envVars, externalSetup)
        const drawerTab: StudioDrawerTab =
          plan.intent === 'add_auth' || plan.intent === 'add_mercado_pago' || plan.intent === 'add_stripe' || plan.intent === 'add_payments'
            ? 'environment'
            : txOutcome.transaction.changedFiles.length > 0
              ? 'files'
              : 'changes'

        return {
          ...prev,
          appState: txOutcome.appState,
          versions: [version, ...prev.versions].slice(0, 30),
          activeVersionId: versionId,
          pendingProposal: undefined,
          status: 'ready',
          lastChanges: changes,
          externalSetup,
          envVars,
          launchReadiness,
            messages: prev.messages.map((m) =>
              m.id === existMessageId
                ? {
                    ...m,
                    content: summaryText,
                    result: messageResult,
                    outcome: 'applied' as const,
                    messageType: 'assistant_result' as const,
                    status: 'completed' as const,
                    workingSteps: activity ? activityStepsToWorkingSteps(activity.steps) : m.workingSteps,
                    nextActions,
                    versionId,
                    rollbackVersionId,
                    command: p.command,
                  }
                : m,
            ),
          activityLog: [
            logActivity({
              userPrompt: p.command,
              proposedChanges: p.proposedChanges,
              appliedChanges: result.humanSummary,
              versionId,
              externalRequirementsAdded: externalSetup.map((e) => e.name),
              status: 'applied',
            }),
            ...prev.activityLog,
          ].slice(0, 50),
          gitSync: gitSyncAfterApply(prev.gitSync, versionId, prev.buildMode),
          drawerTab,
          previewRoute:
            plan.intent === 'improve_design' || plan.intent === 'improve_current_page_professionally'
              ? plan.screen ?? 'home'
              : plan.intent === 'improve_screen_design' && plan.screen
                ? plan.screen === 'home'
                  ? 'home'
                  : plan.screen
                : previewRouteAfterPlan(plan, prev.previewRoute),
          conversationMemory: {
            ...prev.conversationMemory,
            lastIntent: plan.intent as StudioIntent,
            lastTargetPage: plan.screen ?? prev.previewRoute,
            lastChangedFiles: txOutcome.transaction.changedFiles,
            lastChangedAreas: plan.affectedAreas,
            lastVersionId: versionId,
            pendingPlan: false,
          },
          previewContext: {
            status: 'ok',
            lastCommand: p.command,
            lastVersionId: versionId,
            recentChangedFiles: txOutcome.transaction.changedFiles,
          },
        }
      })

        setLiveActivity(null)
        setFeedback(summaryText)
        clearConstruction()
        setThinking(false)
        if (shouldOpenSaveModal) {
          setPendingSaveVersionId(versionId)
          setSaveChangesOpen(true)
        }
        return true
      } catch (e) {
        if (e instanceof StudioRunCancelled) {
          clearConstruction()
          setThinking(false)
          return false
        }
        clearConstruction()
        setThinking(false)
        const errorText =
          e instanceof StudioRunTimeout
            ? lang === 'es'
              ? 'Se cortó el tiempo de espera. Probá de nuevo.'
              : 'Timed out. Please try again.'
            : lang === 'es'
              ? 'Algo falló al armar los cambios.'
              : 'Something failed while building your changes.'
        persist((prev) => ({
          ...prev,
          status: 'ready',
          messages: prev.messages.map((m) =>
            m.id === existMessageId && m.status === 'running'
              ? {
                  ...m,
                  content: errorText,
                  status: 'completed' as const,
                  outcome: 'failed_to_apply' as const,
                  messageType: 'assistant_error' as const,
                }
              : m,
          ),
        }))
        if (activity) {
          persistActivity(failApplyTransactionActivity(activity, lang))
        }
        setFeedback(errorText)
        return false
      }
    },
    [build.id, build.name, build.originalIdea, clearConstruction, ctx, liveActivity, persist, persistActivity, setConstructionPhase, studio],
  )

  const sendCommand = useCallback(
    async (command: string, options?: { autoApply?: boolean; images?: StudioChatImage[] }) => {
      const trimmed = command.trim()
      const attachedImages = options?.images?.length ? options.images : undefined
      if ((!trimmed && !attachedImages?.length) || busy) return null

      const runId = runControlRef.current.start()
      const lang = ctx.language?.toLowerCase().startsWith('span') ? 'es' : 'en'
      const effectiveCommand = trimmed || defaultImageCommand(lang)
      const imagePayload =
        attachedImages ? await prepareStudioImagesForApi(attachedImages) : undefined

      const makeUserMsg = (text: string): StudioMessage => ({
        id: uid(),
        role: 'user',
        content: text,
        command: text,
        messageType: 'user_message',
        createdAt: new Date().toISOString(),
        attachments: attachedImages?.map(({ id: _id, ...rest }) => rest),
      })
      const studioRoute = handleStudioMessage(effectiveCommand, {
        build,
        studio,
        ctx,
        hasProjectFiles: projectFiles.listFiles(build.id).length > 0,
      })

      if (studioRoute.kind === 'restore_version') {
        const targetVersionId =
          studio.conversationMemory?.lastVersionId ??
          studio.versions.find((v) => v.id !== studio.activeVersionId)?.id
        const userMsg = makeUserMsg(trimmed || effectiveCommand)
        if (targetVersionId) {
          const restored = restoreVersion(studio, targetVersionId, build.id, ctx)
          const vNum = restored.versions.find((v) => v.id === targetVersionId)?.number
          persist({
            ...restored,
            messages: [
              ...studio.messages,
              userMsg,
              {
                id: uid(),
                role: 'exist' as const,
                content:
                  lang === 'es'
                    ? `Restauré la versión v${vNum ?? ''}.`
                    : `Restored version v${vNum ?? ''}.`,
                outcome: 'applied' as const,
                messageType: 'assistant_result' as const,
                status: 'completed' as const,
                versionId: targetVersionId,
                createdAt: new Date().toISOString(),
              },
            ],
            lastChanges: restored.versions.find((v) => v.id === targetVersionId)?.changes ?? [],
            drawerTab: 'versions',
          })
        } else {
          persist((prev) => ({
            ...prev,
            messages: [
              ...prev.messages,
              userMsg,
              {
                id: uid(),
                role: 'exist' as const,
                content:
                  lang === 'es'
                    ? 'No hay una versión anterior para restaurar.'
                    : 'No previous version to restore.',
                outcome: 'info' as const,
                messageType: 'assistant_clarification' as const,
                status: 'completed' as const,
                createdAt: new Date().toISOString(),
              },
            ],
          }))
        }
        return null
      }

      // Saludos / chat corto — respuesta instantánea, sin agente ni spinner de build.
      if (isInstantChatMessage(trimmed) && !attachedImages?.length) {
        const chat = instantChatResponse(trimmed, lang)
        const userMsg = makeUserMsg(trimmed)
        persist((prev) => ({
          ...prev,
          status: 'ready',
          messages: [
            ...prev.messages,
            userMsg,
            {
              id: uid(),
              role: 'exist' as const,
              content: chat.content,
              outcome: conversationalOutcomeToEngine(chat),
              messageType: 'assistant_clarification' as const,
              status: 'completed' as const,
              suggestions: chat.suggestions,
              createdAt: new Date().toISOString(),
            },
          ],
        }))
        return null
      }

      if (isStudioChatQuestion(trimmed) && !looksLikeBuildRequest(trimmed) && !attachedImages?.length) {
        const userMsg = makeUserMsg(trimmed)
        const existMsgId = uid()
        setThinking(true)
        persist((prev) => ({
          ...prev,
          status: 'thinking',
          messages: [
            ...prev.messages,
            userMsg,
            {
              id: existMsgId,
              role: 'exist' as const,
              content: lang === 'es' ? 'Pensando…' : 'Thinking…',
              messageType: 'assistant_understanding' as const,
              status: 'running' as const,
              linkedUserMessageId: userMsg.id,
              createdAt: new Date().toISOString(),
            },
          ],
        }))
        try {
          const chat = await runStudioChatApi({
            command: trimmed,
            language: lang,
            buildName: build.name,
            originalIdea: build.originalIdea,
            productType: ctx.productType,
            market: ctx.market,
          })
          persist((prev) => ({
            ...prev,
            status: 'ready',
            messages: prev.messages.map((m) =>
              m.id === existMsgId
                ? {
                    ...m,
                    content: chat.message,
                    outcome: 'info' as const,
                    messageType: 'assistant_clarification' as const,
                    status: 'completed' as const,
                  }
                : m,
            ),
          }))
        } catch (chatErr) {
          const errMsg = chatErr instanceof Error ? chatErr.message : String(chatErr)
          persist((prev) => ({
            ...prev,
            status: 'ready',
            messages: prev.messages.map((m) =>
              m.id === existMsgId
                ? {
                    ...m,
                    content: errMsg,
                    outcome: 'info' as const,
                    messageType: 'assistant_error' as const,
                    status: 'completed' as const,
                  }
                : m,
            ),
          }))
        } finally {
          setThinking(false)
        }
        return null
      }

      const inlineFileCount = projectFiles.listFiles(build.id).length
      if (
        attachedImages?.length &&
        inlineFileCount === 0 &&
        !looksLikeBuildRequest(effectiveCommand)
      ) {
        const userMsg = makeUserMsg(effectiveCommand)
        const existMsgId = uid()
        setThinking(true)
        persist((prev) => ({
          ...prev,
          status: 'thinking',
          messages: [
            ...prev.messages,
            userMsg,
            {
              id: existMsgId,
              role: 'exist' as const,
              content: lang === 'es' ? 'Analizando la imagen…' : 'Analyzing the image…',
              messageType: 'assistant_understanding' as const,
              status: 'running' as const,
              linkedUserMessageId: userMsg.id,
              createdAt: new Date().toISOString(),
            },
          ],
        }))
        try {
          const chat = await runStudioChatApi({
            command: effectiveCommand,
            language: lang,
            buildName: build.name,
            originalIdea: build.originalIdea,
            productType: ctx.productType,
            market: ctx.market,
            images: imagePayload,
          })
          persist((prev) => ({
            ...prev,
            status: 'ready',
            messages: prev.messages.map((m) =>
              m.id === existMsgId
                ? {
                    ...m,
                    content: chat.message,
                    outcome: 'info' as const,
                    messageType: 'assistant_clarification' as const,
                    status: 'completed' as const,
                  }
                : m,
            ),
          }))
        } catch (chatErr) {
          const errMsg = chatErr instanceof Error ? chatErr.message : String(chatErr)
          persist((prev) => ({
            ...prev,
            status: 'ready',
            messages: prev.messages.map((m) =>
              m.id === existMsgId
                ? {
                    ...m,
                    content: errMsg,
                    outcome: 'info' as const,
                    messageType: 'assistant_error' as const,
                    status: 'completed' as const,
                  }
                : m,
            ),
          }))
        } finally {
          setThinking(false)
        }
        return null
      }

      const thread = resolveConversationThread(trimmed, studio.messages)
      if (thread.kind === 'summarize_last' || thread.kind === 'challenge_last_apply') {
        const challenge =
          thread.kind === 'challenge_last_apply'
            ? buildChallengeLastApplyResponse({
                buildName: build.name,
                messages: studio.messages,
                versions: studio.versions,
                lang,
              })
            : null
        const content =
          thread.kind === 'summarize_last'
            ? buildSummarizeThreadResponse({
                buildName: build.name,
                messages: studio.messages,
                versions: studio.versions,
                lang,
              })
            : challenge!.content
        const suggestions = challenge?.suggestions

        const userMsg = makeUserMsg(trimmed)
        persist((prev) => ({
          ...prev,
          status: 'ready',
          messages: [
            ...prev.messages,
            userMsg,
            {
              id: uid(),
              role: 'exist' as const,
              content,
              outcome: 'info' as const,
              messageType: 'assistant_clarification' as const,
              status: 'completed' as const,
              suggestions,
              createdAt: new Date().toISOString(),
            },
          ],
        }))
        return null
      }

      const classified = classifyStudioInput(trimmed, studio.messages)
      const isIgnore = /\b(ignorar|ignore)\b/i.test(trimmed)

      const userMsg = makeUserMsg(effectiveCommand)

      if (isLaunchReadOnlyQuery(classified)) {
        const blockers = getEngineLaunchBlockers(build.id, studio, ctx, lang)
        persist((prev) => ({
          ...prev,
          status: 'ready',
          messages: [
            ...prev.messages,
            userMsg,
            {
              id: uid(),
              role: 'exist' as const,
              content: blockers,
              outcome: 'info' as const,
              messageType: 'assistant_clarification' as const,
              status: 'completed' as const,
              createdAt: new Date().toISOString(),
            },
          ],
          drawerTab: 'launch',
        }))
        return null
      }

      const conversational = resolveConversationalResponse(classified, {
        ignoreCommand: isIgnore,
        language: lang,
      })
      if (conversational && !shouldInvokeBuildAgent(classified) && !attachedImages?.length) {
        const chatOutcome = conversationalOutcomeToEngine(conversational)
        persist((prev) => ({
          ...prev,
          status: 'ready',
          messages: [
            ...prev.messages,
            userMsg,
            {
              id: uid(),
              role: 'exist' as const,
              content: conversational.content,
              outcome: chatOutcome,
              messageType: 'assistant_clarification' as const,
              status: 'completed' as const,
              suggestions: conversational.suggestions,
              createdAt: new Date().toISOString(),
            },
          ],
        }))
        return null
      }

      if (!looksLikeBuildRequest(effectiveCommand) && !attachedImages?.length) {
        const chat =
          conversational ??
          instantChatResponse(trimmed, lang)
        const chatOutcome = conversationalOutcomeToEngine(chat)
        persist((prev) => ({
          ...prev,
          status: 'ready',
          messages: [
            ...prev.messages,
            userMsg,
            {
              id: uid(),
              role: 'exist' as const,
              content: chat.content,
              outcome: chatOutcome,
              messageType: 'assistant_clarification' as const,
              status: 'completed' as const,
              suggestions: chat.suggestions,
              createdAt: new Date().toISOString(),
            },
          ],
        }))
        return null
      }

      const existMsgId = uid()
      const existPlaceholder: StudioMessage = {
        id: existMsgId,
        role: 'exist',
        content: lang === 'es' ? 'Pensando…' : 'Thinking…',
        messageType: 'assistant_understanding',
        status: 'running',
        linkedUserMessageId: userMsg.id,
        command: effectiveCommand,
        createdAt: new Date().toISOString(),
      }

      setThinking(true)
      setFeedback(null)

      let commandActivity: BuildActivity | undefined
      let recentForEngine: StudioMessage[] = []
      let rollbackVersionId = ''
      persist((prev) => {
        rollbackVersionId = prev.activeVersionId
        recentForEngine = [...prev.messages, userMsg, existPlaceholder]
        return { ...prev, status: 'thinking', messages: recentForEngine }
      })

      try {
        ensureProjectFiles(build.id, ctx)
        const projectFileList = projectFiles.listFiles(build.id).map((f) => ({
          path: f.path,
          content: f.content,
        }))
        const hasProjectFiles = projectFileList.length > 0

        let engineResult: EnginePromptResult | null = null
        let agentError: string | null = null

        if (isUnstyledDesignComplaint(effectiveCommand)) {
          const repairPlan = buildLocalStyleRepairPlan(
            build.id,
            ctx,
            studio.previewRoute || 'login',
            lang,
          )
          if (repairPlan) {
            engineResult = {
              outcome: 'proposed',
              message: repairPlan.summary,
              plan: repairPlan,
            }
          }
        }

        if (!engineResult && STUDIO_CAPABILITIES.llmFileGeneration && hasProjectFiles && (looksLikeBuildRequest(effectiveCommand) || attachedImages?.length)) {
          persist((prev) => ({
            ...prev,
            messages: prev.messages.map((m) =>
              m.id === existMsgId
                ? {
                    ...m,
                    content:
                      lang === 'es'
                        ? 'Leyendo tu código y preparando cambios…'
                        : 'Reading your code and preparing changes…',
                  }
                : m,
            ),
          }))

          try {
            const userId = build.userId?.trim() ?? ''
            const preparedInline = prepareFilesForAgent(projectFileList)
            let agentInlineFiles: typeof preparedInline | undefined = preparedInline
            const previewError =
              studio.previewContext?.status === 'error' && studio.previewContext.error ?
                studio.previewContext.error
              : studio.conversationMemory?.lastPreviewError

            if (userId && STUDIO_CAPABILITIES.cloudFileStorage) {
              try {
                const cloudSynced = await syncProjectFilesToCloud(build.id, userId)
                if (cloudSynced) {
                  const verified = await fetchCloudFiles(build.id, userId)
                  if (verified.length > 0) {
                    agentInlineFiles = undefined
                  }
                }
              } catch (syncErr) {
                console.warn('[EXIST] Cloud file sync before agent failed:', syncErr)
              }
            }

            if (!userId.trim() && STUDIO_CAPABILITIES.cloudFileStorage) {
              console.warn('[EXIST] Build missing userId — agent uses inline files only')
            }

            const agent = await runStudioAgentSmart(
              {
                buildId: build.id,
                userId,
                command: effectiveCommand,
                language: lang,
                buildName: build.name,
                originalIdea: build.originalIdea,
                productType: ctx.productType,
                market: ctx.market,
                files: agentInlineFiles,
                previewError,
                images: imagePayload,
                recentMessages: recentForEngine
                  .filter((m) => m.role === 'user' || m.role === 'exist')
                  .slice(-8)
                  .map((m) => ({
                    role: m.role === 'user' ? ('user' as const) : ('assistant' as const),
                    content: m.content,
                  })),
              },
              (job) => {
                const stepLabel = latestAgentJobStepLabel(job.steps)
                if (!stepLabel) return
                persist((prev) => ({
                  ...prev,
                  messages: prev.messages.map((m) =>
                    m.id === existMsgId ? { ...m, content: stepLabel } : m,
                  ),
                }))
              },
            )

            const agentPlan = buildPlanFromAgentResponse(effectiveCommand, lang, agent, build.id, ctx)
            if (agentPlan) {
              engineResult = {
                outcome: 'proposed',
                message: agent.message,
                plan: agentPlan,
              }
            } else if (looksLikeBuildRequest(effectiveCommand) || attachedImages?.length) {
              const localAfterAgent = handleBuildPrompt(build.id, effectiveCommand, ctx, recentForEngine, {
                previewRoute: studio.previewRoute,
                pageIds: studio.appState.pages.map((p) => p.id),
                build,
                studio,
              })
              if (localAfterAgent?.outcome === 'proposed') {
                engineResult = localAfterAgent
              } else {
                engineResult = {
                  outcome: agent.outcome === 'clarification' ? 'clarification' : 'info',
                  message: agent.message,
                }
              }
            } else {
              engineResult = {
                outcome: agent.outcome === 'clarification' ? 'clarification' : 'info',
                message: agent.message,
              }
            }
          } catch (agentErr) {
            console.warn('[EXIST] Studio AI agent failed:', agentErr)
            agentError = agentErr instanceof Error ? agentErr.message : String(agentErr)
          }
        }

        if (!engineResult) {
          if (agentError && hasProjectFiles) {
            const localFallback = handleBuildPrompt(build.id, effectiveCommand, ctx, recentForEngine, {
              previewRoute: studio.previewRoute,
              pageIds: studio.appState.pages.map((p) => p.id),
              build,
              studio,
            })
            if (localFallback?.outcome === 'proposed') {
              engineResult = localFallback
              agentError = null
            }
          }

          if (!engineResult && STUDIO_CAPABILITIES.llmFileGeneration && hasProjectFiles && (looksLikeBuildRequest(effectiveCommand) || attachedImages?.length)) {
            engineResult = {
              outcome: 'info',
              message:
                agentError ??
                (lang === 'es'
                  ? 'No pude completar tu pedido ahora. Probá de nuevo en un momento.'
                  : 'Could not complete your request right now. Try again in a moment.'),
            }
          } else if (!engineResult) {
            engineResult = handleBuildPrompt(build.id, effectiveCommand, ctx, recentForEngine, {
              previewRoute: studio.previewRoute,
              pageIds: studio.appState.pages.map((p) => p.id),
              build,
              studio,
            })
          }
        }

        if (!engineResult) {
          clearConstruction()
          setThinking(false)
          const errorText =
            lang === 'es'
              ? 'No pude procesar ese pedido. Probá de nuevo.'
              : 'Could not process that request. Try again.'
          persist((prev) => ({
            ...prev,
            status: 'ready',
            messages: prev.messages.map((m) =>
              m.id === existMsgId
                ? {
                    ...m,
                    content: errorText,
                    status: 'completed' as const,
                    outcome: 'info' as const,
                    messageType: 'assistant_error' as const,
                  }
                : m,
            ),
          }))
          if (commandActivity) {
            persistActivity(cancelBuildActivity(commandActivity, lang, 'error'))
          }
          return null
        }

        if (engineResult.outcome !== 'proposed') {
          const content =
            engineResult.outcome === 'read_only'
              ? getEngineLaunchBlockers(build.id, studio, ctx, lang)
              : engineResult.message
          const isAgentFailure = Boolean(agentError) && engineResult.outcome === 'info'
          const msgType =
            isAgentFailure || engineResult.outcome === 'failed_to_apply'
              ? 'assistant_error'
              : engineResult.outcome === 'read_only'
                ? outcomeToMessageType('info')
                : outcomeToMessageType(engineResult.outcome)

          persist((prev) => ({
            ...prev,
            status: 'ready',
            messages: prev.messages.map((m) =>
              m.id === existMsgId
                ? {
                    ...m,
                    content,
                    outcome: engineResult.outcome === 'read_only' ? 'info' : engineResult.outcome,
                    messageType: msgType,
                    suggestions: engineResult.suggestions,
                    status: 'completed' as const,
                  }
                : m,
            ),
            pendingProposal: undefined,
            drawerTab: engineResult.outcome === 'read_only' ? 'launch' : prev.drawerTab,
            activityLog: [
              logActivity({
                userPrompt: trimmed,
                proposedChanges: [],
                appliedChanges: [],
                externalRequirementsAdded: [],
                status: engineResult.outcome === 'read_only' ? 'proposed' : 'cancelled',
              }),
              ...prev.activityLog,
            ].slice(0, 50),
          }))
          clearConstruction()
          setThinking(false)
          if (commandActivity) {
            persistActivity(cancelBuildActivity(commandActivity, lang, 'error'))
          }
          return null
        }

        const plan = engineResult.plan!
        pendingPlansRef.current.set(plan.id, plan)
        const proposal = enrichProposalForAgent(plan, planToProposal(plan, ctx), ctx, lang)

        const shouldAutoApply =
          Boolean(options?.autoApply) &&
          !proposal.readOnly &&
          (plan.intent === 'llm_agent' || (proposal.canAutoApply && !proposal.requiresConfirmation))

        if (shouldAutoApply) {
          const gate = needsGitHubGate(
            plan.intent as StudioIntent,
            studio.buildMode,
            studio.githubConnection.connected,
            Boolean(studio.repoConnection),
          )
          if (gate !== 'none') {
            pendingCommandRef.current = trimmed
            setGithubSetupOpen(true)
            const gateMsg =
              lang === 'es'
                ? 'Para convertir esto en software real, conectá GitHub. También podés seguir en modo solo preview.'
                : 'To turn this into real software, connect GitHub. You can also continue in preview-only mode.'
            persist((prev) => ({
              ...prev,
              status: 'ready',
              messages: prev.messages.map((m) =>
                m.id === existMsgId
                  ? {
                      ...m,
                      content: gateMsg,
                      outcome: 'info' as const,
                      messageType: 'assistant_clarification' as const,
                      status: 'completed' as const,
                    }
                  : m,
              ),
              pendingProposal: proposal,
              drawerTab: 'source',
            }))
            clearConstruction()
            setThinking(false)
            if (commandActivity) {
              persistActivity(cancelBuildActivity(commandActivity, lang, 'github_gate'))
            }
            return null
          }

          const understandingContent = buildUnderstandingLine(plan, proposal, ctx, lang, plan.screen)

          commandActivity = createBuildActivity(existMsgId, trimmed, lang)
          setLiveActivity(commandActivity)
          setActivityOpen(true)

          persist((prev) => ({
            ...prev,
            messages: prev.messages.map((m) =>
              m.id === existMsgId
                ? {
                    ...m,
                    content: understandingContent,
                    messageType: 'assistant_working' as const,
                    workingSteps: defaultWorkingSteps(lang),
                    status: 'running' as const,
                    outcome: 'proposed' as const,
                  }
                : m,
            ),
            pendingProposal: proposal,
          }))
          await withStudioTimeout(
            applyPlanWithProgress(proposal, plan, {
              existMessageId: existMsgId,
              runId,
              rollbackVersionId,
              activity: commandActivity,
            }),
          )
          return proposal
        }

        clearConstruction()
        setThinking(false)

        const understandingContent = buildUnderstandingLine(plan, proposal, ctx, lang, plan.screen)
        const planMsgId = uid()
        const understandingMsg: StudioMessage = {
          id: existMsgId,
          role: 'exist',
          content: understandingContent,
          messageType: 'assistant_understanding',
          status: 'completed',
          linkedUserMessageId: userMsg.id,
          command: trimmed,
          createdAt: new Date().toISOString(),
        }
        const planMsg: StudioMessage = {
          id: planMsgId,
          role: 'exist',
          content:
            lang === 'es'
              ? 'Revisá el plan y tocá Aplicar cuando estés listo.'
              : 'Review the plan and tap Apply when ready.',
          messageType: 'assistant_plan',
          proposal,
          outcome: 'proposed',
          status: 'completed',
          linkedUserMessageId: userMsg.id,
          command: trimmed,
          createdAt: new Date().toISOString(),
        }

        persist((prev) => ({
          ...prev,
          status: 'ready',
          messages: prev.messages
            .filter((m) => m.id !== existMsgId)
            .concat(understandingMsg, planMsg),
          pendingProposal: proposal,
          activityLog: [
            logActivity({
              userPrompt: trimmed,
              proposedChanges: proposal.proposedChanges,
              appliedChanges: [],
              externalRequirementsAdded: [],
              status: 'proposed',
            }),
            ...prev.activityLog,
          ].slice(0, 50),
        }))
        if (commandActivity) {
          persistActivity(pauseBuildActivityForApproval(commandActivity, lang))
        }
        return proposal
      } catch (e) {
        if (e instanceof StudioRunCancelled) {
          clearConstruction()
          setThinking(false)
          return null
        }
        clearConstruction()
        setThinking(false)
        const errorText =
          e instanceof StudioRunTimeout
            ? lang === 'es'
              ? 'Se cortó el tiempo de espera. Probá de nuevo.'
              : 'Timed out. Please try again.'
            : lang === 'es'
              ? 'No pude terminar ese pedido. Probá de nuevo.'
              : 'Could not finish that request. Try again.'
        persist((prev) => ({
          ...prev,
          status: 'ready',
          messages: prev.messages.map((m) =>
            m.id === existMsgId && m.status === 'running'
              ? {
                  ...m,
                  content: errorText,
                  status: 'completed' as const,
                  outcome: 'info' as const,
                  messageType: 'assistant_error' as const,
                }
              : m,
          ),
          pendingProposal: prev.pendingProposal,
        }))
        if (liveActivity?.status === 'running') {
          persistActivity(cancelBuildActivity(liveActivity, lang, 'error'))
        }
        setFeedback(errorText)
        return null
      }
    },
    [applyPlanWithProgress, build.id, build.name, build.originalIdea, busy, clearConstruction, ctx, liveActivity, persist, persistActivity, setConstructionPhase, studio.messages, studio.versions, studio.previewRoute, studio.appState.pages, studio.buildMode, studio.githubConnection, studio.repoConnection],
  )

  const applyProposal = useCallback(
    async (proposal?: StudioProposal, options?: { force?: boolean }) => {
      const p = proposal ?? studio.pendingProposal
      if (!p || p.readOnly) return
      if (!options?.force && busy) return

      const plan = resolvePlan(p)
      if (!plan) {
        setFeedback(p.language === 'es' ? 'No pude aplicar el plan. Probá de nuevo.' : 'Could not apply plan. Try again.')
        return
      }

      const existMessageId =
        [...studio.messages].reverse().find((m) => m.messageType === 'assistant_plan' && m.proposal)?.id ??
        [...studio.messages].reverse().find((m) => m.proposal)?.id ??
        [...studio.messages].reverse().find((m) => m.role === 'exist')?.id
      if (!existMessageId) return

      const runId = runControlRef.current.start()
      const rollbackVersionId = studio.activeVersionId
      const lang = p.language

      if (options?.force) {
        clearConstruction()
        setThinking(false)
      }

      const activity = createBuildActivity(existMessageId, p.command, lang)
      setLiveActivity(activity)
      setActivityOpen(true)

      persist((prev) => ({
        ...prev,
        status: 'applying',
        messages: prev.messages.map((m) =>
          m.id === existMessageId
            ? {
                ...m,
                status: 'running' as const,
                messageType: 'assistant_working' as const,
                workingSteps: defaultWorkingSteps(lang),
                content: lang === 'es' ? 'Aplicando los cambios…' : 'Applying changes…',
                proposal: undefined,
                outcome: undefined,
              }
            : m,
        ),
      }))

      await withStudioTimeout(
        applyPlanWithProgress(p, plan, {
          existMessageId,
          runId,
          rollbackVersionId,
          activity,
        }),
      )
    },
    [applyPlanWithProgress, busy, resolvePlan, studio.activeVersionId, studio.messages, studio.pendingProposal],
  )

  const modifyProposal = useCallback(() => {
    const cmd = studio.pendingProposal?.command ?? ''
    if (liveActivity?.status === 'warning') {
      persistActivity(cancelBuildActivity(liveActivity, locale, 'user_stop'))
    }
    persist({
      ...studio,
      pendingProposal: undefined,
      status: 'ready',
    })
    return cmd
  }, [locale, liveActivity, persist, persistActivity, studio])

  const saveManualVersion = useCallback(() => {
    const snapshot = projectFiles.snapshotFiles(build.id, 'Manual save', 'Manual save')
    const appState = refreshPreviewFromFiles(build.id, ctx)
    const baseline = activeVersion?.appState

    if (baseline && JSON.stringify(baseline) === JSON.stringify(appState)) {
      const lang = appState.copy?.locale ?? 'en'
      setFeedback(lang === 'es' ? 'No hay cambios nuevos para guardar.' : 'No new changes to save.')
      return false
    }

    const versionNumber = (studio.versions[0]?.number ?? 0) + 1
    const versionId = crypto.randomUUID()
    const command = appState.copy?.locale === 'es' ? 'Guardado manual' : 'Manual save'
    const changes = stampChanges([{
      id: uid(),
      label: command,
      area: 'UI',
      status: 'applied',
    }], versionId)

    const version = {
      ...createVersion(command, appState, changes, build.name, versionNumber),
      id: versionId,
      title: command,
      changes,
      fileSnapshotId: snapshot.id,
      changedFiles: projectFiles.listFiles(build.id).map((f) => f.path),
    }

    persist({
      ...studio,
      appState,
      versions: [version, ...studio.versions].slice(0, 30),
      activeVersionId: versionId,
      lastChanges: changes,
      gitSync: gitSyncAfterApply(studio.gitSync, versionId, studio.buildMode),
      activityLog: [
        logActivity({
          userPrompt: command,
          proposedChanges: [],
          appliedChanges: changes.map((c) => c.label),
          versionId,
          externalRequirementsAdded: [],
          status: 'applied',
        }),
        ...studio.activityLog,
      ].slice(0, 50),
      drawerTab: 'versions',
    })
    setFeedback(null)
    return true
  }, [activeVersion?.appState, build.id, build.name, ctx, persist, studio])

  const cancelProposal = useCallback(() => {
    if (liveActivity?.status === 'warning') {
      persistActivity(cancelBuildActivity(liveActivity, locale, 'user_stop'))
    }
    persist({
      ...studio,
      pendingProposal: undefined,
      status: 'ready',
      activityLog: [
        logActivity({
          userPrompt: studio.pendingProposal?.command ?? '',
          proposedChanges: studio.pendingProposal?.proposedChanges ?? [],
          appliedChanges: [],
          externalRequirementsAdded: [],
          status: 'cancelled',
        }),
        ...studio.activityLog,
      ].slice(0, 50),
    })
  }, [locale, liveActivity, persist, persistActivity, studio])

  const rollbackMessage = useCallback(
    (messageId: string) => {
      const msg = studio.messages.find((m) => m.id === messageId)
      if (!msg?.versionId || !msg.rollbackVersionId || msg.status === 'rolled_back') return

      const target = studio.versions.find((v) => v.id === msg.rollbackVersionId)
      const rolled = studio.versions.find((v) => v.id === msg.versionId)
      if (!target || !rolled) return

      const restored = restoreVersion(studio, msg.rollbackVersionId, build.id, ctx)
      const keptVersions = studio.versions.filter((v) => v.number <= target.number)
      const lang = ctx.language?.toLowerCase().startsWith('span') ? 'es' : 'en'
      const note =
        lang === 'es'
          ? 'Volví al paso anterior y deshice los últimos cambios.'
          : 'Went back one step and undid the latest changes.'

      persist({
        ...restored,
        versions: keptVersions,
        messages: [
          ...studio.messages.map((m) =>
            m.id === messageId ? { ...m, status: 'rolled_back' as const } : m,
          ),
          {
            id: uid(),
            role: 'exist',
            content: note,
            outcome: 'info',
            status: 'completed',
            createdAt: new Date().toISOString(),
          },
        ],
        drawerTab: 'files',
      })
      setFeedback(note)
    },
    [build.id, ctx, persist, studio],
  )

  const restoreVersionById = useCallback(
    (versionId: string) => {
      const restored = restoreVersion(studio, versionId, build.id, ctx)
      const vNum = restored.versions.find((v) => v.id === versionId)?.number
      persist({
        ...restored,
        lastChanges: restored.versions.find((v) => v.id === versionId)?.changes ?? [],
        activityLog: [
          logActivity({
            userPrompt: 'Restore version',
            proposedChanges: [],
            appliedChanges: [`Restored v${vNum}`],
            versionId,
            externalRequirementsAdded: [],
            status: 'restored',
          }),
          ...studio.activityLog,
        ].slice(0, 50),
        drawerTab: 'changes',
      })
    },
    [build.id, ctx, persist, studio],
  )

  const setDrawerTab = useCallback(
    (tab: StudioDrawerTab) => persist({ ...studio, drawerTab: tab }),
    [persist, studio],
  )

  const setPreviewRoute = useCallback(
    (route: string) => persist({ ...studio, previewRoute: route }),
    [persist, studio],
  )

  const setDeviceMode = useCallback(
    (mode: 'desktop' | 'mobile') => persist({ ...studio, deviceMode: mode }),
    [persist, studio],
  )

  const reportPreviewError = useCallback(
    (error: Omit<StudioPreviewError, 'capturedAt'>) => {
      const captured: StudioPreviewError = { ...error, capturedAt: new Date().toISOString() }
      persist((prev) => ({
        ...prev,
        previewContext: {
          status: 'error',
          error: captured,
          lastCommand: prev.conversationMemory?.lastIntent,
          lastVersionId: prev.conversationMemory?.lastVersionId ?? prev.activeVersionId,
          recentChangedFiles: prev.conversationMemory?.lastChangedFiles,
        },
        conversationMemory: {
          ...prev.conversationMemory,
          lastPreviewError: captured,
        },
      }))
    },
    [persist],
  )

  const clearPreviewError = useCallback(() => {
    persist((prev) => ({
      ...prev,
      previewContext: {
        ...prev.previewContext,
        status: 'ok',
        error: undefined,
      },
    }))
  }, [persist])

  const updateEnvVar = useCallback(
    (id: string, value: string) => {
      const envVars = studio.envVars.map((v) =>
        v.id === id ? { ...v, value, status: value ? ('added' as const) : ('missing' as const) } : v,
      )
      const launchReadiness = calculateLaunchReadiness(studio.appState, envVars, studio.externalSetup)
      persist({ ...studio, envVars, launchReadiness })
    },
    [persist, studio],
  )

  const markExternalDone = useCallback(
    (id: string) => {
      const externalSetup = studio.externalSetup.map((e) =>
        e.id === id ? { ...e, status: 'done' as const } : e,
      )
      const launchReadiness = calculateLaunchReadiness(studio.appState, studio.envVars, externalSetup)
      persist({ ...studio, externalSetup, launchReadiness })
    },
    [persist, studio],
  )

  const createGitHubPr = useCallback(
    async (versionId?: string) => {
      const version = studio.versions.find((v) => v.id === (versionId ?? studio.activeVersionId))
      if (!version) return

      const branch = branchNameFromCommand(version.command)
      const envNames = studio.envVars.filter((v) => v.required).map((v) => v.name)
      const externalNames = studio.externalSetup.map((e) => e.name)

      let pr: { url: string; number: number; branch: string; mock?: boolean }
      let prTitle: string

      if (studio.repoConnection && studio.buildMode === 'real_build') {
        const created = await createPrFromVersion(build.id, studio.repoConnection, version, envNames, externalNames)
        pr = { url: created.url, number: created.number, branch: created.branch, mock: created.mock }
        prTitle = created.title
      } else {
        const changeSet = prepareGitChangeSet(
          build.id,
          version,
          version.intent ?? 'unknown',
          envNames,
          externalNames,
        )
        const legacy = await createPullRequest(build.id, {
          title: changeSet.commitMessage,
          description: changeSet.prBody,
          branch,
          command: version.command,
          changes: version.changes,
          versionNumber: version.number,
          envRequired: studio.envVars.map((v) => v.name),
          externalRequired: externalNames,
        })
        pr = legacy
        prTitle = changeSet.commitMessage
      }

      const versions = studio.versions.map((v) =>
        v.id === version.id
          ? versionAfterPr(v, pr, studio.gitSync.repoUrl ?? studio.repoConnection?.repo.url ?? '')
          : v,
      )

      const mockLabel = pr.mock !== false ? ' (mock)' : ''
      persist({
        ...studio,
        versions,
        gitSync: markVersionSynced(studio.gitSync, version.id, {
          status: 'pr_created',
          currentBranch: pr.branch,
          openPrs: [{ title: prTitle, url: pr.url, branch: pr.branch, number: pr.number }],
          repoName: studio.gitSync.repoName ?? studio.repoConnection?.repo.name,
          repoUrl: studio.gitSync.repoUrl ?? studio.repoConnection?.repo.url,
          isMock: studio.githubConnection.isMock,
        }),
        activityLog: [
          logActivity({
            userPrompt: version.command,
            proposedChanges: [],
            appliedChanges: [`PR created${mockLabel}: ${pr.url}`],
            versionId: version.id,
            externalRequirementsAdded: [],
            status: 'git_synced',
          }),
          ...studio.activityLog,
        ].slice(0, 50),
        drawerTab: 'source',
      })
    },
    [build.id, persist, studio],
  )

  const commitVersionToMainHandler = useCallback(
    async (versionId?: string) => {
      const version = studio.versions.find((v) => v.id === (versionId ?? studio.activeVersionId))
      if (!version || !studio.repoConnection) return

      const commit = await commitVersionToMain(build.id, studio.repoConnection, version)
      const versions = studio.versions.map((v) =>
        v.id === version.id
          ? versionAfterCommit(v, commit, studio.repoConnection!.repo.url)
          : v,
      )

      persist({
        ...studio,
        versions,
        gitSync: markVersionSynced(studio.gitSync, version.id, {
          status: 'committed_to_main',
          currentBranch: commit.branch,
          latestCommit: commit.message,
          latestCommitSha: commit.sha,
          isMock: commit.mock !== false,
        }),
        drawerTab: 'source',
      })
    },
    [build.id, persist, studio],
  )

  const handleConnectGitHub = useCallback(async () => {
    if (!build.userId?.trim()) {
      setFeedback(
        locale === 'es'
          ? 'Iniciá sesión en EXIST antes de conectar GitHub.'
          : 'Sign in to EXIST before connecting GitHub.',
      )
      return
    }
    setGithubBusy(true)
    try {
      if (STUDIO_CAPABILITIES.realGitHub) {
        const status = await fetchGitHubStatus()
        if (!status.configured) {
          setFeedback(
            locale === 'es'
              ? 'GitHub OAuth no está configurado en el servidor (GITHUB_CLIENT_ID / SECRET).'
              : 'GitHub OAuth is not configured on the server (GITHUB_CLIENT_ID / SECRET).',
          )
          return
        }
        if (status.persistentStorage === false) {
          setFeedback(
            locale === 'es'
              ? 'Falta DATABASE_URL en el servidor. GitHub no puede guardar la conexión en producción.'
              : 'DATABASE_URL is missing on the server. GitHub cannot persist connections in production.',
          )
          return
        }
      }

      if (studio.githubConnection.connected && studio.githubConnection.isMock) {
        await new Promise<void>((resolve) => {
          persist((prev) => {
            resolve()
            return { ...prev, ...studioAfterGitHubDisconnect(defaultGitHubConnection()) }
          })
        })
      }

      const result = await connectGitHub(build.userId, window.location.href)
      if (result === 'redirecting') return
      persist({ ...studio, ...studioAfterGitHubConnect(result) })
      setGithubSetupOpen(true)
    } catch (e) {
      const msg = e instanceof Error ? e.message : ''
      setFeedback(
        locale === 'es'
          ? msg
            ? `No pude conectar GitHub: ${msg}`
            : 'No pude conectar GitHub. Revisá que el servidor tenga GITHUB_CLIENT_ID y GITHUB_CLIENT_SECRET.'
          : msg
            ? `Could not connect GitHub: ${msg}`
            : 'Could not connect GitHub. Check server GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET.',
      )
    } finally {
      setGithubBusy(false)
    }
  }, [build.userId, locale, persist, studio])

  const handleRefreshGitHub = useCallback(() => {
    void syncGitHubFromServer({ openSetup: true, strict: true })
  }, [syncGitHubFromServer])

  const handlePreviewOnly = useCallback(() => {
    persist({ ...studio, ...studioAfterPreviewOnly() })
    setGithubSetupOpen(false)
    const cmd = pendingCommandRef.current
    pendingCommandRef.current = null
    if (cmd) void sendCommand(cmd, { autoApply: true })
  }, [persist, studio, sendCommand])

  const handleCreateRepo = useCallback(
    async (input: {
      name: string
      owner: string
      visibility: 'public' | 'private'
      description: string
      initializeWithReadme: boolean
    }) => {
      setGithubBusy(true)
      try {
        const { repo, initialCommit } = await createAndConnectRepo(
          {
            name: input.name,
            owner: input.owner,
            visibility: input.visibility,
            description: input.description,
            initializeWithReadme: input.initializeWithReadme,
            addGitignore: true,
          },
          build.name,
          build.id,
        )
        repo.latestCommit = initialCommit
        persist({
          ...studio,
          ...studioAfterRepoConnect(repo, studio.githubConnection, initialCommit.message),
        })
        setGithubSetupOpen(false)
        const cmd = pendingCommandRef.current
        pendingCommandRef.current = null
        if (cmd) void sendCommand(cmd, { autoApply: true })
      } finally {
        setGithubBusy(false)
      }
    },
    [build.name, persist, studio, sendCommand],
  )

  const handleConnectExistingRepo = useCallback(
    async (owner: string, name: string) => {
      setGithubBusy(true)
      try {
        const repo = await connectExistingRepo({ owner, name })
        persist({
          ...studio,
          ...studioAfterRepoConnect(repo, studio.githubConnection),
        })
        setGithubSetupOpen(false)
        const cmd = pendingCommandRef.current
        pendingCommandRef.current = null
        if (cmd) void sendCommand(cmd, { autoApply: true })
      } finally {
        setGithubBusy(false)
      }
    },
    [persist, studio, sendCommand],
  )

  const handleSaveToGitHubChoice = useCallback(
    async (option: SaveToGitHubOption) => {
      const versionId = pendingSaveVersionId ?? studio.activeVersionId
      setSaveChangesOpen(false)
      setPendingSaveVersionId(null)

      if (option === 'discard') return

      if (option === 'exist_only') {
        const versions = studio.versions.map((v) => (v.id === versionId ? versionPreviewOnly(v) : v))
        persist({
          ...studio,
          versions,
          gitSync: { ...studio.gitSync, status: 'preview_only_changes' },
        })
        return
      }

      if (option === 'pull_request') {
        await createGitHubPr(versionId)
        return
      }

      if (option === 'commit_main') {
        await commitVersionToMainHandler(versionId)
      }
    },
    [commitVersionToMainHandler, createGitHubPr, pendingSaveVersionId, persist, studio],
  )

  const openGitHubSetup = useCallback(() => setGithubSetupOpen(true), [])

  const disconnectRepo = useCallback(() => {
    persist({
      ...studio,
      buildMode: 'unset',
      repoConnection: undefined,
      gitSync: {
        ...studio.gitSync,
        status: studio.githubConnection.connected ? 'github_connected_no_repo' : 'no_github_connected',
        repoName: undefined,
        repoUrl: undefined,
        unsyncedVersionIds: studio.gitSync.unsyncedVersionIds,
      },
    })
  }, [persist, studio])

  const disconnectGitHubAccount = useCallback(async () => {
    const wasMock = studio.githubConnection.isMock
    setGithubBusy(true)
    try {
      const connection = await disconnectGitHub({ wasMock })
      persist({ ...studio, ...studioAfterGitHubDisconnect(connection) })
      setFeedback(
        locale === 'es' ? 'Cuenta de GitHub desvinculada.' : 'GitHub account disconnected.',
      )
    } catch {
      persist({ ...studio, ...studioAfterGitHubDisconnect(defaultGitHubConnection()) })
      setFeedback(
        wasMock
          ? locale === 'es'
            ? 'Cuenta de prueba quitada. Ahora podés conectar tu GitHub real.'
            : 'Test account removed. You can connect your real GitHub now.'
          : locale === 'es'
            ? 'No pude desvincular GitHub. Probá de nuevo.'
            : 'Could not disconnect GitHub. Try again.',
      )
    } finally {
      setGithubBusy(false)
    }
  }, [locale, persist, studio])

  const connectRepoMock = useCallback(
    (repoName: string) => {
      void handleCreateRepo({
        name: repoName,
        owner: studio.githubConnection.githubUser ?? 'dev-user',
        visibility: 'private',
        description: build.name,
        initializeWithReadme: true,
      })
    },
    [build.name, handleCreateRepo, studio.githubConnection.githubUser],
  )

  const exportProject = useCallback(() => {
    if (requiresGitHubForExport() && !isRealBuild(studio)) {
      setGithubSetupOpen(true)
      setFeedback(
        locale === 'es'
          ? 'Para exportar código real, conectá GitHub primero.'
          : 'Connect GitHub first to export real code.',
      )
      return 0
    }
    const count = downloadProjectExport(build.id, build.name)
    setFeedback(locale === 'es' ? 'Copia de seguridad descargada.' : 'Backup downloaded.')
    return count
  }, [build.id, build.name, locale, studio])

  const saveProjectFile = useCallback(
    (path: string, content: string) => {
      projectFiles.writeFile(build.id, path, content, 'user')
      setFilesVersion((v) => v + 1)
      const nextApp = refreshPreviewFromFiles(build.id, ctx)
      persist((prev) => ({
        ...prev,
        appState: nextApp,
        status: 'ready',
      }))
      void syncProjectFilesToCloud(build.id, build.userId, 'Manual edit', path)
      setFeedback(locale === 'es' ? 'Archivo guardado.' : 'File saved.')
    },
    [build.id, build.userId, ctx, locale, persist],
  )

  const deployProject = useCallback(async () => {
    const files = projectFiles.listFiles(build.id).map((f) => ({ path: f.path, content: f.content }))
    if (!files.length) {
      setFeedback(locale === 'es' ? 'No hay archivos para desplegar.' : 'No files to deploy.')
      return null
    }
    setDeploying(true)
    setFeedback(null)
    try {
      const result = await deployBuildToVercel(build.name, files, build.userId)
      persist((prev) => ({
        ...prev,
        gitSync: {
          ...prev.gitSync,
          deployPreviewUrl: result.url || prev.gitSync.deployPreviewUrl,
          deployStatus: result.status === 'READY' ? 'ready' : 'building',
        },
      }))
      setFeedback(
        locale === 'es'
          ? `Deploy iniciado${result.url ? `: ${result.url}` : ''}`
          : `Deploy started${result.url ? `: ${result.url}` : ''}`,
      )
      return result
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Deploy failed'
      setFeedback(msg)
      return null
    } finally {
      setDeploying(false)
    }
  }, [build.id, build.name, build.userId, locale, persist])

  const newChat = useCallback(() => {
    if (busy) return
    runControlRef.current.cancel()
    clearConstruction()
    setThinking(false)
    setFeedback(null)
    persist((prev) => newStudioChat(prev, locale))
  }, [busy, clearConstruction, locale, persist])

  const switchChat = useCallback(
    (chatId: string) => {
      if (busy || chatId === studio.activeChatId) return
      runControlRef.current.cancel()
      clearConstruction()
      setThinking(false)
      setFeedback(null)
      persist((prev) => switchStudioChat(prev, chatId, locale))
    },
    [busy, clearConstruction, locale, persist, studio.activeChatId],
  )

  const deleteChat = useCallback(
    (chatId: string) => {
      if (busy) return
      persist((prev) => deleteStudioChat(prev, chatId, locale))
    },
    [busy, locale, persist],
  )

  return {
    studio,
    activeVersion,
    thinking,
    busy,
    construction,
    launchScore,
    launchBlockers,
    feedback,
    projectFiles: projectFilesList,
    projectStats,
    lastFileDiffs,
    previewLogs,
    deploying,
    exportProject,
    saveProjectFile,
    deployProject,
    sendCommand,
    stopConstruction,
    rollbackMessage,
    newChat,
    switchChat,
    deleteChat,
    applyProposal,
    modifyProposal,
    cancelProposal,
    saveManualVersion,
    restoreVersionById,
    setDrawerTab,
    setPreviewRoute,
    setDeviceMode,
    reportPreviewError,
    clearPreviewError,
    updateEnvVar,
    markExternalDone,
    createGitHubPr,
    connectRepoMock,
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
    githubSetupOpen,
    setGithubSetupOpen,
    saveChangesOpen,
    setSaveChangesOpen,
    pendingSaveVersionId,
    githubBusy,
    persist,
    activeBuildActivity,
    activityOpen,
    setActivityOpen,
  }
}
