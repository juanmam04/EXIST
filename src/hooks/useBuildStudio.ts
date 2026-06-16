import { useCallback, useMemo, useState } from 'react'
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
  appStateEquals,
  applyChanges,
  augmentChangesWithSetup,
  buildContextFromBuild,
  calculateLaunchReadiness,
  createVersion,
  generateChangesSummary,
  generateEnvVars,
  generateExternalRequirements,
  getLaunchBlockers,
  getLaunchScore,
  migrateStudioState,
  noMutationMessage,
  proposeChanges,
  restoreVersion,
  unsupportedIntentMessage,
} from '../services/buildStudioService'
import { formatLaunchBlockersMessage } from '../services/buildStudio/launchBlockers'
import { normalizeStudioIntent } from '../services/buildStudio/intentNormalizer'
import {
  branchNameFromCommand,
  commitMessageFromCommand,
  createPullRequest,
  markVersionSynced,
  prDescriptionFromVersion,
} from '../services/gitSyncService'

function uid(): string {
  return crypto.randomUUID()
}

function mergeEnvVars(
  previous: ReturnType<typeof generateEnvVars>,
  next: ReturnType<typeof generateEnvVars>,
) {
  const byId = new Map(previous.map((v) => [v.id, v]))
  return next.map((v) => {
    const old = byId.get(v.id)
    if (!old?.value) return v
    return { ...v, value: old.value, status: old.status }
  })
}

function mergeExternalSetup(
  previous: ReturnType<typeof generateExternalRequirements>,
  next: ReturnType<typeof generateExternalRequirements>,
) {
  const byId = new Map(previous.map((e) => [e.id, e]))
  return next.map((e) => {
    const old = byId.get(e.id)
    return old?.status === 'done' ? { ...e, status: 'done' as const } : e
  })
}

function stampChanges(
  changes: ReturnType<typeof generateChangesSummary>,
  versionId: string,
): ReturnType<typeof generateChangesSummary> {
  const at = new Date().toISOString()
  return changes.map((c) => ({ ...c, versionId, createdAt: at }))
}

export function useBuildStudio(build: Build) {
  const { updateBuild } = useBuilds()
  const [thinking, setThinking] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)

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

      const { intent, language } = normalizeStudioIntent(trimmed)
      const proposal = proposeChanges(trimmed, ctx, studio.appState)

      if (!proposal) {
        const existMsg: StudioMessage = {
          id: uid(),
          role: 'exist',
          content: unsupportedIntentMessage(language),
          createdAt: new Date().toISOString(),
        }
        const activity: StudioActivity = {
          id: uid(),
          timestamp: new Date().toISOString(),
          userPrompt: trimmed,
          proposedChanges: [],
          appliedChanges: [],
          externalRequirementsAdded: [],
          status: 'cancelled',
        }
        persist({
          ...studio,
          status: 'ready',
          messages: [...studio.messages, userMsg, existMsg],
          pendingProposal: undefined,
          activityLog: [activity, ...studio.activityLog].slice(0, 50),
        })
        setThinking(false)
        return null
      }

      if (proposal.readOnly && intent === 'blocking_launch') {
        const blockersMsg = formatLaunchBlockersMessage(studio, language)
        const existMsg: StudioMessage = {
          id: uid(),
          role: 'exist',
          content: blockersMsg,
          proposal,
          createdAt: new Date().toISOString(),
        }
        const activity: StudioActivity = {
          id: uid(),
          timestamp: new Date().toISOString(),
          userPrompt: trimmed,
          proposedChanges: proposal.proposedChanges,
          appliedChanges: [],
          externalRequirementsAdded: [],
          status: 'proposed',
        }
        persist({
          ...studio,
          status: 'ready',
          messages: [...studio.messages, userMsg, existMsg],
          pendingProposal: undefined,
          drawerTab: 'launch',
          activityLog: [activity, ...studio.activityLog].slice(0, 50),
        })
        setThinking(false)
        return proposal
      }

      const existMsg: StudioMessage = {
        id: uid(),
        role: 'exist',
        content: proposal.understanding,
        proposal,
        createdAt: new Date().toISOString(),
      }

      const activity: StudioActivity = {
        id: uid(),
        timestamp: new Date().toISOString(),
        userPrompt: trimmed,
        proposedChanges: proposal.proposedChanges,
        appliedChanges: [],
        externalRequirementsAdded: [],
        status: 'proposed',
      }

      const next: StudioState = {
        ...studio,
        status: 'ready',
        messages: [...studio.messages, userMsg, existMsg],
        pendingProposal: proposal,
        activityLog: [activity, ...studio.activityLog].slice(0, 50),
      }

      persist(next)
      setThinking(false)
      return proposal
    },
    [ctx, persist, studio, thinking],
  )

  const applyProposal = useCallback(
    async (proposal?: StudioProposal) => {
      const p = proposal ?? studio.pendingProposal
      if (!p || p.readOnly) return

      persist({ ...studio, status: 'applying' })
      await new Promise((r) => setTimeout(r, 300))

      const before = studio.appState
      const after = applyChanges(p, before, ctx)

      if (appStateEquals(before, after)) {
        const existMsg: StudioMessage = {
          id: uid(),
          role: 'exist',
          content: noMutationMessage(p.language),
          createdAt: new Date().toISOString(),
        }
        persist({
          ...studio,
          status: 'ready',
          messages: [...studio.messages, existMsg],
          pendingProposal: undefined,
        })
        return
      }

      const versionNumber = (studio.versions[0]?.number ?? 0) + 1
      const versionId = crypto.randomUUID()
      let changes = augmentChangesWithSetup(before, after, generateChangesSummary(before, after))
      changes = stampChanges(changes, versionId)

      const version = createVersion(p.command, after, changes, build.name, versionNumber)
      const versionWithId = { ...version, id: versionId, changes }

      const externalSetup = mergeExternalSetup(studio.externalSetup, generateExternalRequirements(after))
      const envVars = mergeEnvVars(studio.envVars, generateEnvVars(after))
      const launchReadiness = calculateLaunchReadiness(after, envVars, externalSetup)

      const activity: StudioActivity = {
        id: uid(),
        timestamp: new Date().toISOString(),
        userPrompt: p.command,
        proposedChanges: p.proposedChanges,
        appliedChanges: changes.map((c) => c.label),
        versionId,
        externalRequirementsAdded: externalSetup.map((e) => e.name),
        status: 'applied',
      }

      const gitSync = {
        ...studio.gitSync,
        status: 'unsaved_changes' as const,
        unsyncedVersionIds: [...studio.gitSync.unsyncedVersionIds, versionId],
      }

      const drawerTab: StudioDrawerTab =
        p.intent === 'add_auth' || p.intent === 'add_mercado_pago' || p.intent === 'add_stripe' || p.intent === 'add_payments'
          ? 'environment'
          : 'changes'

      persist({
        ...studio,
        appState: after,
        versions: [versionWithId, ...studio.versions].slice(0, 30),
        activeVersionId: versionId,
        pendingProposal: undefined,
        status: 'ready',
        lastChanges: changes,
        externalSetup,
        envVars,
        launchReadiness,
        activityLog: [activity, ...studio.activityLog].slice(0, 50),
        gitSync,
        drawerTab,
        previewRoute: after.pages[0]?.id ?? studio.previewRoute,
      })
    },
    [build.name, ctx, persist, studio],
  )

  const saveManualVersion = useCallback(() => {
    const baseline = activeVersion?.appState ?? studio.appState
    if (appStateEquals(baseline, studio.appState)) {
      const lang = studio.appState.copy?.locale ?? 'en'
      setFeedback(lang === 'es' ? 'No hay cambios nuevos para guardar.' : 'No new changes to save.')
      return false
    }

    const versionNumber = (studio.versions[0]?.number ?? 0) + 1
    const versionId = crypto.randomUUID()
    const command = studio.appState.copy?.locale === 'es' ? 'Guardado manual' : 'Manual save'
    let changes = augmentChangesWithSetup(baseline, studio.appState, generateChangesSummary(baseline, studio.appState))
    if (!changes.length) {
      changes = [{
        id: uid(),
        label: command,
        area: 'UI',
        status: 'applied',
        versionId,
        createdAt: new Date().toISOString(),
      }]
    } else {
      changes = stampChanges(changes, versionId)
    }

    const version = {
      ...createVersion(command, studio.appState, changes, build.name, versionNumber),
      id: versionId,
      title: command,
      changes,
    }

    const externalSetup = mergeExternalSetup(studio.externalSetup, generateExternalRequirements(studio.appState))
    const envVars = mergeEnvVars(studio.envVars, generateEnvVars(studio.appState))
    const launchReadiness = calculateLaunchReadiness(studio.appState, envVars, externalSetup)

    const activity: StudioActivity = {
      id: uid(),
      timestamp: new Date().toISOString(),
      userPrompt: command,
      proposedChanges: [],
      appliedChanges: changes.map((c) => c.label),
      versionId,
      externalRequirementsAdded: [],
      status: 'applied',
    }

    persist({
      ...studio,
      versions: [version, ...studio.versions].slice(0, 30),
      activeVersionId: versionId,
      lastChanges: changes,
      externalSetup,
      envVars,
      launchReadiness,
      gitSync: {
        ...studio.gitSync,
        status: 'unsaved_changes',
        unsyncedVersionIds: [...studio.gitSync.unsyncedVersionIds, versionId],
      },
      activityLog: [activity, ...studio.activityLog].slice(0, 50),
      drawerTab: 'versions',
    })
    setFeedback(null)
    return true
  }, [activeVersion?.appState, build.name, persist, studio])

  const cancelProposal = useCallback(() => {
    const activity: StudioActivity = {
      id: uid(),
      timestamp: new Date().toISOString(),
      userPrompt: studio.pendingProposal?.command ?? '',
      proposedChanges: studio.pendingProposal?.proposedChanges ?? [],
      appliedChanges: [],
      externalRequirementsAdded: [],
      status: 'cancelled',
    }
    persist({
      ...studio,
      pendingProposal: undefined,
      status: 'ready',
      activityLog: [activity, ...studio.activityLog].slice(0, 50),
    })
  }, [persist, studio])

  const restoreVersionById = useCallback(
    (versionId: string) => {
      const restored = restoreVersion(studio, versionId)
      const vNum = restored.versions.find((v) => v.id === versionId)?.number
      const activity: StudioActivity = {
        id: uid(),
        timestamp: new Date().toISOString(),
        userPrompt: 'Restore version',
        proposedChanges: [],
        appliedChanges: [`Restored v${vNum}`],
        versionId,
        externalRequirementsAdded: [],
        status: 'restored',
      }
      persist({
        ...restored,
        lastChanges: restored.versions.find((v) => v.id === versionId)?.changes ?? [],
        activityLog: [activity, ...studio.activityLog].slice(0, 50),
        drawerTab: 'changes',
      })
    },
    [persist, studio],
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
      const pr = await createPullRequest(build.id, {
        title: commitMessageFromCommand(version.command),
        description: prDescriptionFromVersion(
          version,
          studio.envVars.filter((v) => v.required).map((v) => v.name),
          studio.externalSetup.map((e) => e.name),
        ),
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

      const gitSync = markVersionSynced(studio.gitSync, version.id, {
        status: 'pr_created',
        currentBranch: branch,
        openPrs: [{ title: commitMessageFromCommand(version.command), url: pr.url, branch }],
        repoName: studio.gitSync.repoName ?? `${build.name.toLowerCase().replace(/\s+/g, '-')}`,
        repoUrl: studio.gitSync.repoUrl ?? 'https://github.com/exist-demo/repo',
        isMock: true,
      })

      const activity: StudioActivity = {
        id: uid(),
        timestamp: new Date().toISOString(),
        userPrompt: version.command,
        proposedChanges: [],
        appliedChanges: [`PR created (mock): ${pr.url}`],
        versionId: version.id,
        externalRequirementsAdded: [],
        status: 'git_synced',
      }

      persist({
        ...studio,
        versions,
        gitSync,
        activityLog: [activity, ...studio.activityLog].slice(0, 50),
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
