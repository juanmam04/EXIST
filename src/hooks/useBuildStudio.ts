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
  applyChanges,
  calculateLaunchReadiness,
  createVersion,
  generateChangesSummary,
  generateEnvVars,
  generateExternalRequirements,
  getLaunchBlockers,
  getLaunchScore,
  migrateStudioState,
  proposeChanges,
  restoreVersion,
} from '../services/buildStudioService'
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

function norm(s: string): string {
  return s.trim().toLowerCase()
}

export function useBuildStudio(build: Build) {
  const { updateBuild } = useBuilds()
  const [thinking, setThinking] = useState(false)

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

  const sendCommand = useCallback(
    async (command: string) => {
      const trimmed = command.trim()
      if (!trimmed || thinking) return

      const userMsg: StudioMessage = {
        id: uid(),
        role: 'user',
        content: trimmed,
        createdAt: new Date().toISOString(),
      }

      setThinking(true)
      persist({ ...studio, status: 'thinking', messages: [...studio.messages, userMsg] })

      await new Promise((r) => setTimeout(r, 350))

      const ctx = { buildName: build.name, originalIdea: build.originalIdea, productType: build.buildConfig?.productType }
      const proposal = proposeChanges(trimmed, ctx, studio.appState)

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

      if (proposal.canAutoApply && !proposal.requiresConfirmation) {
        return proposal
      }
      return proposal
    },
    [build.name, build.originalIdea, build.buildConfig?.productType, persist, studio, thinking],
  )

  const applyProposal = useCallback(
    async (proposal?: StudioProposal) => {
      const p = proposal ?? studio.pendingProposal
      if (!p) return

      persist({ ...studio, status: 'applying' })
      await new Promise((r) => setTimeout(r, 300))

      const before = studio.appState
      const after = applyChanges(p, before, build.name)
      const changes = p.changes.length ? p.changes : generateChangesSummary(before, after)
      const versionNumber = (studio.versions[0]?.number ?? 0) + 1
      const version = createVersion(p.command, after, changes, build.name, versionNumber)

      const externalSetup = generateExternalRequirements(after)
      const envVars = generateEnvVars(after)
      const launchReadiness = calculateLaunchReadiness(after, envVars, externalSetup)

      const activity: StudioActivity = {
        id: uid(),
        timestamp: new Date().toISOString(),
        userPrompt: p.command,
        proposedChanges: p.proposedChanges,
        appliedChanges: changes.map((c) => c.label),
        versionId: version.id,
        externalRequirementsAdded: externalSetup.map((e) => e.name),
        status: 'applied',
      }

      const gitSync = {
        ...studio.gitSync,
        status: 'unsaved_changes' as const,
        unsyncedVersionIds: [...studio.gitSync.unsyncedVersionIds, version.id],
      }

      const drawerTab = norm(p.command).includes('blocking launch') ? 'launch' as const : 'changes' as const

      persist({
        ...studio,
        appState: after,
        versions: [version, ...studio.versions].slice(0, 30),
        activeVersionId: version.id,
        pendingProposal: undefined,
        status: 'ready',
        lastChanges: changes,
        externalSetup,
        envVars,
        launchReadiness,
        activityLog: [activity, ...studio.activityLog].slice(0, 50),
        gitSync,
        drawerTab,
      })
    },
    [build, persist, studio],
  )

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
      const activity: StudioActivity = {
        id: uid(),
        timestamp: new Date().toISOString(),
        userPrompt: `Restore version`,
        proposedChanges: [],
        appliedChanges: [`Restored v${restored.versions.find((v) => v.id === versionId)?.number}`],
        versionId,
        externalRequirementsAdded: [],
        status: 'restored',
      }
      persist({
        ...restored,
        activityLog: [activity, ...studio.activityLog].slice(0, 50),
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
        appliedChanges: [`PR created: ${pr.url}`],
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
    persist,
  }
}
