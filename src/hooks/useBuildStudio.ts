import { useCallback, useMemo, useRef, useState } from 'react'
import type { Build } from '../types/build'
import { useBuilds } from '../context/BuildsContext'
import type {
  StudioActivity,
  StudioDrawerTab,
  StudioMessage,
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
  applyBuildPlan,
  createEngineVersionMeta,
  getEngineLaunchBlockers,
  handleBuildPrompt,
  planToProposal,
  prepareGitChangeSet,
} from '../services/buildEngine/buildEngine'
import type { BuildPlan } from '../services/buildEngine/types'
import * as projectFiles from '../services/projectFiles/projectFileService'
import { refreshPreviewFromFiles } from '../services/preview/previewRuntime'
import {
  branchNameFromCommand,
  createPullRequest,
  markVersionSynced,
} from '../services/gitSyncService'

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

export function useBuildStudio(build: Build) {
  const { updateBuild } = useBuilds()
  const [thinking, setThinking] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)
  const pendingPlansRef = useRef<Map<string, BuildPlan>>(new Map())

  const studio = useMemo(
    () => migrateStudioState(build.workspace.studio, build),
    [build.workspace.studio, build],
  )

  const persist = useCallback(
    (next: StudioState) => {
      updateBuild(build.id, (b) => ({
        ...b,
        workspace: { ...b.workspace, studio: next },
        updatedAt: new Date().toISOString(),
      }))
    },
    [build.id, updateBuild],
  )

  const activeVersion = studio.versions.find((v) => v.id === studio.activeVersionId) ?? studio.versions[0]
  const launchScore = getLaunchScore(studio.launchReadiness)
  const launchBlockers = getLaunchBlockers(studio.launchReadiness)
  const ctx = useMemo(() => buildContextFromBuild(build), [build])

  const sendCommand = useCallback(
    async (command: string) => {
      const trimmed = command.trim()
      if (!trimmed || thinking) return null

      const userMsg: StudioMessage = {
        id: uid(),
        role: 'user',
        content: trimmed,
        createdAt: new Date().toISOString(),
      }

      setThinking(true)
      setFeedback(null)
      persist({ ...studio, status: 'thinking', messages: [...studio.messages, userMsg] })

      await new Promise((r) => setTimeout(r, 350))

      const engineResult = handleBuildPrompt(build.id, trimmed, ctx, studio.messages)
      const lang = ctx.language?.toLowerCase().startsWith('span') ? 'es' : 'en'

      if (engineResult.outcome !== 'proposed') {
        const content =
          engineResult.outcome === 'read_only'
            ? getEngineLaunchBlockers(build.id, studio, ctx, lang)
            : engineResult.message

        const existMsg: StudioMessage = {
          id: uid(),
          role: 'exist',
          content,
          outcome: engineResult.outcome === 'read_only' ? 'info' : engineResult.outcome,
          suggestions: engineResult.suggestions,
          createdAt: new Date().toISOString(),
        }

        persist({
          ...studio,
          status: 'ready',
          messages: [...studio.messages, userMsg, existMsg],
          pendingProposal: undefined,
          drawerTab: engineResult.outcome === 'read_only' ? 'launch' : studio.drawerTab,
          activityLog: [
            logActivity({
              userPrompt: trimmed,
              proposedChanges: [],
              appliedChanges: [],
              externalRequirementsAdded: [],
              status: engineResult.outcome === 'read_only' ? 'proposed' : 'cancelled',
            }),
            ...studio.activityLog,
          ].slice(0, 50),
        })
        setThinking(false)
        return null
      }

      const plan = engineResult.plan!
      pendingPlansRef.current.set(plan.id, plan)
      const proposal = planToProposal(plan, ctx)

      const existMsg: StudioMessage = {
        id: uid(),
        role: 'exist',
        content: engineResult.message || proposal.understanding,
        proposal,
        outcome: 'proposed',
        createdAt: new Date().toISOString(),
      }

      persist({
        ...studio,
        status: 'ready',
        messages: [...studio.messages, userMsg, existMsg],
        pendingProposal: proposal,
        activityLog: [
          logActivity({
            userPrompt: trimmed,
            proposedChanges: proposal.proposedChanges,
            appliedChanges: [],
            externalRequirementsAdded: [],
            status: 'proposed',
          }),
          ...studio.activityLog,
        ].slice(0, 50),
      })
      setThinking(false)
      return proposal
    },
    [build.id, ctx, persist, studio, thinking],
  )

  const applyProposal = useCallback(
    async (proposal?: StudioProposal) => {
      const p = proposal ?? studio.pendingProposal
      if (!p || p.readOnly) return

      const plan = p.enginePlanId ? pendingPlansRef.current.get(p.enginePlanId) : undefined
      if (!plan) return

      persist({ ...studio, status: 'applying' })
      await new Promise((r) => setTimeout(r, 300))

      const versionNumber = (studio.versions[0]?.number ?? 0) + 1
      const versionId = crypto.randomUUID()
      const result = applyBuildPlan(build.id, plan, ctx, versionId)

      if (!result.applied || result.changedFiles.length === 0) {
        persist({
          ...studio,
          status: 'ready',
          messages: [
            ...studio.messages,
            {
              id: uid(),
              role: 'exist',
              content: noMutationMessage(p.language),
              createdAt: new Date().toISOString(),
            },
          ],
          pendingProposal: undefined,
        })
        return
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
      }

      const envVars = result.envVars.map((v) => {
        const old = studio.envVars.find((e) => e.id === v.id)
        return old?.value ? { ...v, value: old.value, status: old.status } : v
      })
      const externalSetup = result.externalSetup.map((e) => {
        const old = studio.externalSetup.find((x) => x.id === e.id)
        return old?.status === 'done' ? { ...e, status: 'done' as const } : e
      })
      const launchReadiness = calculateLaunchReadiness(result.appState, envVars, externalSetup)

      const drawerTab: StudioDrawerTab =
        plan.intent === 'add_auth' || plan.intent === 'add_mercado_pago' || plan.intent === 'add_stripe' || plan.intent === 'add_payments'
          ? 'environment'
          : 'changes'

      pendingPlansRef.current.delete(plan.id)
      persist({
        ...studio,
        appState: result.appState,
        versions: [version, ...studio.versions].slice(0, 30),
        activeVersionId: versionId,
        pendingProposal: undefined,
        status: 'ready',
        lastChanges: changes,
        externalSetup,
        envVars,
        launchReadiness,
        activityLog: [
          logActivity({
            userPrompt: p.command,
            proposedChanges: p.proposedChanges,
            appliedChanges: [...result.humanSummary, `Files: ${result.changedFiles.join(', ')}`],
            versionId,
            externalRequirementsAdded: externalSetup.map((e) => e.name),
            status: 'applied',
          }),
          ...studio.activityLog,
        ].slice(0, 50),
        gitSync: {
          ...studio.gitSync,
          status: 'unsaved_changes',
          unsyncedVersionIds: [...studio.gitSync.unsyncedVersionIds, versionId],
        },
        drawerTab,
        previewRoute: result.appState.pages[0]?.id ?? studio.previewRoute,
      })
    },
    [build.id, build.name, ctx, persist, studio],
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
      gitSync: {
        ...studio.gitSync,
        status: 'unsaved_changes',
        unsyncedVersionIds: [...studio.gitSync.unsyncedVersionIds, versionId],
      },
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
      const changeSet = prepareGitChangeSet(
        build.id,
        version,
        version.intent ?? 'unknown',
        studio.envVars.filter((v) => v.required).map((v) => v.name),
        studio.externalSetup.map((e) => e.name),
      )

      const pr = await createPullRequest(build.id, {
        title: changeSet.commitMessage,
        description: changeSet.prBody,
        branch,
        command: version.command,
        changes: version.changes,
        versionNumber: version.number,
        envRequired: studio.envVars.map((v) => v.name),
        externalRequired: studio.externalSetup.map((e) => e.name),
      })

      const versions = studio.versions.map((v) =>
        v.id === version.id
          ? { ...v, gitBranch: branch, prUrl: pr.url, syncedToGitHub: true }
          : v,
      )

      persist({
        ...studio,
        versions,
        gitSync: markVersionSynced(studio.gitSync, version.id, {
          status: 'pr_created',
          currentBranch: branch,
          openPrs: [{ title: changeSet.commitMessage, url: pr.url, branch }],
          repoName: studio.gitSync.repoName ?? `${build.name.toLowerCase().replace(/\s+/g, '-')}`,
          repoUrl: studio.gitSync.repoUrl ?? 'https://github.com/exist-demo/repo',
          isMock: true,
        }),
        activityLog: [
          logActivity({
            userPrompt: version.command,
            proposedChanges: [],
            appliedChanges: [`PR created (mock): ${pr.url}`, ...changeSet.changedFiles],
            versionId: version.id,
            externalRequirementsAdded: [],
            status: 'git_synced',
          }),
          ...studio.activityLog,
        ].slice(0, 50),
        drawerTab: 'source',
      })
    },
    [build.id, build.name, persist, studio],
  )

  const connectRepoMock = useCallback(
    (repoName: string) => {
      persist({
        ...studio,
        gitSync: {
          ...studio.gitSync,
          status: 'repo_connected',
          repoName,
          repoUrl: `https://github.com/exist-demo/${repoName}`,
          isMock: true,
        },
      })
    },
    [persist, studio],
  )

  return {
    studio,
    activeVersion,
    thinking,
    launchScore,
    launchBlockers,
    feedback,
    sendCommand,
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
    persist,
  }
}
