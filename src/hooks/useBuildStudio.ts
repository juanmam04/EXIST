import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { STUDIO_CONSTRUCTION_STEP_MS } from '../lib/studioConfig'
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
} from '../types/studio'
import {
  buildContextFromBuild,
  calculateLaunchReadiness,
  createVersion,
  getLaunchBlockers,
  getLaunchScore,
  migrateStudioState,
  noMutationMessage,
  restoreVersion,
} from '../services/buildStudioService'
import {
  advanceBuildActivity,
  cancelBuildActivity,
  completeBuildActivityStep,
  createBuildActivity,
  finishBuildActivity,
  planActivityDescriptions,
  understandActivityDescription,
} from '../services/buildStudio/buildActivity'
import { buildAppliedResult, formatSimpleAppliedMessage, summarizeLastChange } from '../services/buildStudio/appliedResponse'
import { technicalDetailLines } from '../lib/studioSurfaceCopy'
import { normalizeStudioIntent } from '../services/buildStudio/intentNormalizer'
import {
  applyBuildPlan,
  createEngineVersionMeta,
  getEngineLaunchBlockers,
  handleBuildPrompt,
  planToProposal,
  prepareGitChangeSet,
} from '../services/buildEngine/buildEngine'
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
  connectExistingRepo,
  createAndConnectRepo,
  createPrFromVersion,
  commitVersionToMain,
  fetchGitHubConnection,
  setGitHubUserIdProvider,
} from '../services/github'
import { needsGitHubGate, requiresGitHubForExport } from '../lib/githubRequirements'
import {
  gitSyncAfterApply,
  isRealBuild,
  studioAfterGitHubConnect,
  studioAfterPreviewOnly,
  studioAfterRepoConnect,
  versionAfterCommit,
  versionAfterPr,
  versionPreviewOnly,
} from '../lib/githubStudioState'
import type { SaveToGitHubOption } from '../types/github'
import { downloadProjectExport } from '../services/projectFiles/exportProject'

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

    if (githubResult === 'connected') {
      void fetchGitHubConnection(build.userId).then((connection) => {
        persist((prev) => ({ ...prev, ...studioAfterGitHubConnect(connection) }))
        setGithubSetupOpen(true)
        cleanUrl()
      })
      return
    }

    if (githubResult === 'error') {
      const reason = params.get('reason')
      setFeedback(reason ? `GitHub: ${decodeURIComponent(reason)}` : 'No se pudo conectar GitHub.')
      cleanUrl()
    }
  }, [build.userId, persist])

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
    [build.id, studio.versions.length, studio.activeVersionId],
  )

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

      try {
        setThinking(true)
        let activity = startActivity ?? liveActivity
        if (activity) {
          const { plan: planDesc } = planActivityDescriptions(plan, ctx, lang)
          activity = completeBuildActivityStep(activity, 'context', lang === 'es' ? 'Contexto del producto leído.' : 'Product context loaded.')
          activity = completeBuildActivityStep(activity, 'plan', planDesc)
          setLiveActivity(activity)
          persistActivity(activity)
        }

        setConstructionPhase('write', { fileCount: plan.fileOperations.length })
        persist((prev) => ({ ...prev, status: 'applying' }))
        await constructionPause(pause, runId)

        if (activity) {
          const { apply: applyDesc } = planActivityDescriptions(plan, ctx, lang)
          activity = advanceBuildActivity(activity, 'apply', applyDesc)
          setLiveActivity(activity)
        }

        let versionNumber = 1
        persist((prev) => {
          versionNumber = (prev.versions[0]?.number ?? 0) + 1
          return prev
        })

        const versionId = crypto.randomUUID()

        setConstructionPhase('write', { fileCount: plan.fileOperations.length })
        const result = applyBuildPlan(build.id, plan, ctx, versionId)

        if (!result.applied || result.changedFiles.length === 0) {
          clearConstruction()
          setThinking(false)
          if (activity) {
            persistActivity(finishBuildActivity(activity, { failed: true }))
          }
          persist((prev) => ({
            ...prev,
            status: 'ready',
            messages: prev.messages.map((m) =>
              m.id === existMessageId
                ? {
                    ...m,
                    content: noMutationMessage(p.language),
                    status: 'completed' as const,
                    outcome: 'info' as const,
                  }
                : m,
            ),
            pendingProposal: undefined,
          }))
          return false
        }

        if (activity) {
          activity = completeBuildActivityStep(
            activity,
            'apply',
            lang === 'es' ? 'Apliqué los cambios en tu producto.' : 'Applied changes to your product.',
            technicalDetailLines(result.changedFiles, lang).join('\n'),
          )
        }

        setConstructionPhase('preview', { fileCount: result.changedFiles.length })
        await constructionPause(pause, runId)

        if (activity) {
          activity = completeBuildActivityStep(
            activity,
            'preview',
            lang === 'es' ? 'Preview actualizada.' : 'Preview refreshed.',
          )
          setLiveActivity(activity)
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
        const appliedResult = buildAppliedResult(plan, ctx, versionNumber, result.changedFiles, lang)
        const summaryText = formatSimpleAppliedMessage(appliedResult)
        let shouldOpenSaveModal = false

        if (activity) {
          activity = completeBuildActivityStep(
            activity,
            'version',
            lang === 'es' ? `Guardé la versión v${versionNumber}.` : `Saved version v${versionNumber}.`,
          )
          activity = completeBuildActivityStep(
            activity,
            'launch',
            lang === 'es'
              ? 'Marcamos que GitHub todavía no tiene estos cambios.'
              : 'Marked that GitHub does not have these changes yet.',
          )
          activity = finishBuildActivity(activity, {
            versionId,
            relatedChanges: changes,
            advancedDetails: technicalDetailLines(result.changedFiles, lang),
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
        const launchReadiness = calculateLaunchReadiness(result.appState, envVars, externalSetup)
        const drawerTab: StudioDrawerTab =
          plan.intent === 'add_auth' || plan.intent === 'add_mercado_pago' || plan.intent === 'add_stripe' || plan.intent === 'add_payments'
            ? 'environment'
            : result.changedFiles.length > 0
              ? 'files'
              : 'changes'

        return {
          ...prev,
          appState: result.appState,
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
                    result: appliedResult,
                    outcome: 'applied' as const,
                    status: 'completed' as const,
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
                : result.appState.pages[0]?.id ?? prev.previewRoute,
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
        if (e instanceof StudioRunCancelled) return false
        throw e
      }
    },
    [build.id, build.name, build.originalIdea, clearConstruction, ctx, liveActivity, persist, persistActivity, setConstructionPhase],
  )

  const sendCommand = useCallback(
    async (command: string, options?: { autoApply?: boolean }) => {
      const trimmed = command.trim()
      if (!trimmed || busy) return null

      const runId = runControlRef.current.start()
      const lang = ctx.language?.toLowerCase().startsWith('span') ? 'es' : 'en'

      if (normalizeStudioIntent(trimmed).intent === 'summarize_changes') {
        const lastApplied = [...studio.messages].reverse().find((m) => m.role === 'exist' && m.outcome === 'applied')
        const lastVersion = studio.versions.find((v) => v.id === lastApplied?.versionId) ?? studio.versions[0]
        const content = summarizeLastChange(build.name, lastApplied?.result, lastVersion?.number, lang)

        const userMsg: StudioMessage = {
          id: uid(),
          role: 'user',
          content: trimmed,
          createdAt: new Date().toISOString(),
        }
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
              status: 'completed' as const,
              createdAt: new Date().toISOString(),
            },
          ],
        }))
        return null
      }

      const userMsg: StudioMessage = {
        id: uid(),
        role: 'user',
        content: trimmed,
        command: trimmed,
        createdAt: new Date().toISOString(),
      }
      const existMsgId = uid()
      const existPlaceholder: StudioMessage = {
        id: existMsgId,
        role: 'exist',
        content: lang === 'es' ? 'Entendiendo lo que pediste…' : 'Understanding what you asked…',
        status: 'running',
        linkedUserMessageId: userMsg.id,
        command: trimmed,
        createdAt: new Date().toISOString(),
      }

      setThinking(true)
      setFeedback(null)
      setConstructionPhase('interpret')
      setActivityOpen(true)

      const earlyNormalized = normalizeStudioIntent(trimmed)
      const isProfessionalPageImprove = earlyNormalized.intent === 'improve_current_page_professionally'

      const activity = createBuildActivity(existMsgId, trimmed, lang)
      const understood = isProfessionalPageImprove
        ? lang === 'es'
          ? 'Mejorando la landing actual.'
          : 'Improving the current landing page.'
        : understandActivityDescription(trimmed, lang)
      let commandActivity = completeBuildActivityStep(activity, 'understand', understood)
      commandActivity = advanceBuildActivity(
        commandActivity,
        'context',
        isProfessionalPageImprove
          ? lang === 'es'
            ? 'Uso la página de la preview como objetivo.'
            : 'Using the current preview page as the target.'
          : lang === 'es'
            ? 'Revisando pantallas, estilo y estado actual…'
            : 'Reviewing screens, style, and current state…',
      )
      setLiveActivity(commandActivity)

      let recentForEngine: StudioMessage[] = []
      let rollbackVersionId = ''
      persist((prev) => {
        rollbackVersionId = prev.activeVersionId
        recentForEngine = [...prev.messages, userMsg, existPlaceholder]
        return { ...prev, status: 'thinking', messages: recentForEngine }
      })

      try {
        const pause = runControlRef.current.pause.bind(runControlRef.current)
        await constructionPause(pause, runId)

        setConstructionPhase('plan')
        commandActivity = completeBuildActivityStep(
          commandActivity,
          'context',
          lang === 'es' ? 'Contexto del producto leído.' : 'Product context loaded.',
        )
        commandActivity = advanceBuildActivity(
          commandActivity,
          'plan',
          lang === 'es' ? 'Definiendo qué partes del producto tocar…' : 'Deciding which product areas to update…',
        )
        setLiveActivity(commandActivity)
        await constructionPause(pause, runId)

        const engineResult = handleBuildPrompt(build.id, trimmed, ctx, recentForEngine, {
          previewRoute: studio.previewRoute,
          pageIds: studio.appState.pages.map((p) => p.id),
        })

        if (engineResult.outcome !== 'proposed') {
          const content =
            engineResult.outcome === 'read_only'
              ? getEngineLaunchBlockers(build.id, studio, ctx, lang)
              : engineResult.message

          persist((prev) => ({
            ...prev,
            status: 'ready',
            messages: prev.messages.map((m) =>
              m.id === existMsgId
                ? {
                    ...m,
                    content,
                    outcome: engineResult.outcome === 'read_only' ? 'info' : engineResult.outcome,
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
          persistActivity(cancelBuildActivity(commandActivity, lang, 'error'))
          return null
        }

        commandActivity = completeBuildActivityStep(
          commandActivity,
          'plan',
          lang === 'es' ? 'Plan listo.' : 'Plan ready.',
        )
        setLiveActivity(commandActivity)

        const plan = engineResult.plan!
        pendingPlansRef.current.set(plan.id, plan)
        const proposal = planToProposal(plan, ctx)

        const shouldAutoApply =
          Boolean(options?.autoApply) &&
          proposal.canAutoApply &&
          !proposal.requiresConfirmation &&
          !proposal.readOnly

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
                  ? { ...m, content: gateMsg, outcome: 'info' as const, status: 'completed' as const }
                  : m,
              ),
              pendingProposal: proposal,
              drawerTab: 'source',
            }))
            clearConstruction()
            setThinking(false)
            persistActivity(cancelBuildActivity(commandActivity, lang, 'github_gate'))
            return null
          }

          const interpretContent =
            engineResult.message ||
            (lang === 'es'
              ? `Entiendo. ${proposal.understanding}`
              : `Got it. ${proposal.understanding}`)

          persist((prev) => ({
            ...prev,
            messages: prev.messages.map((m) =>
              m.id === existMsgId
                ? {
                    ...m,
                    content: interpretContent,
                    outcome: 'proposed',
                  }
                : m,
            ),
            pendingProposal: proposal,
          }))
          await applyPlanWithProgress(proposal, plan, {
            existMessageId: existMsgId,
            runId,
            rollbackVersionId,
            activity: commandActivity,
          })
          return proposal
        }

        clearConstruction()
        setThinking(false)

        persist((prev) => ({
          ...prev,
          status: 'ready',
          messages: prev.messages.map((m) =>
            m.id === existMsgId
              ? {
                  ...m,
                  content: engineResult.message || proposal.understanding,
                  proposal,
                  outcome: 'proposed',
                  status: 'completed' as const,
                }
              : m,
          ),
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
        return proposal
      } catch (e) {
        if (e instanceof StudioRunCancelled) return null
        throw e
      }
    },
    [applyPlanWithProgress, build.id, build.name, build.originalIdea, busy, clearConstruction, ctx, liveActivity, persist, setConstructionPhase, studio.messages, studio.versions, studio.previewRoute, studio.appState.pages, studio.buildMode, studio.githubConnection, studio.repoConnection],
  )

  const applyProposal = useCallback(
    async (proposal?: StudioProposal) => {
      const p = proposal ?? studio.pendingProposal
      if (!p || p.readOnly || busy) return

      const plan = resolvePlan(p)
      if (!plan) {
        setFeedback(p.language === 'es' ? 'No pude aplicar el plan. Probá de nuevo.' : 'Could not apply plan. Try again.')
        return
      }

      const existMessageId =
        [...studio.messages].reverse().find((m) => m.proposal)?.id ??
        [...studio.messages].reverse().find((m) => m.role === 'exist')?.id
      if (!existMessageId) return

      const runId = runControlRef.current.start()
      const rollbackVersionId = studio.activeVersionId

      persist((prev) => ({
        ...prev,
        messages: prev.messages.map((m) =>
          m.id === existMessageId
            ? {
                ...m,
                status: 'running' as const,
                content: p.language === 'es' ? 'Haciendo los cambios…' : 'Making the changes…',
              }
            : m,
        ),
      }))

      await applyPlanWithProgress(p, plan, { existMessageId, runId, rollbackVersionId })
    },
    [applyPlanWithProgress, busy, resolvePlan, studio.activeVersionId, studio.messages, studio.pendingProposal],
  )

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
  }, [persist, studio])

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
    setGithubBusy(true)
    try {
      const result = await connectGitHub(build.userId)
      if (result === 'redirecting') return
      persist({ ...studio, ...studioAfterGitHubConnect(result) })
      setGithubSetupOpen(true)
    } finally {
      setGithubBusy(false)
    }
  }, [build.userId, persist, studio])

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
    exportProject,
    sendCommand,
    stopConstruction,
    rollbackMessage,
    newChat,
    switchChat,
    deleteChat,
    applyProposal,
    cancelProposal,
    saveManualVersion,
    restoreVersionById,
    setDrawerTab,
    setPreviewRoute,
    setDeviceMode,
    updateEnvVar,
    markExternalDone,
    createGitHubPr,
    connectRepoMock,
    handleConnectGitHub,
    handlePreviewOnly,
    handleCreateRepo,
    handleConnectExistingRepo,
    handleSaveToGitHubChoice,
    commitVersionToMainHandler,
    openGitHubSetup,
    disconnectRepo,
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
