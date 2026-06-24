import type { Build, BuildStage, BuildWorkspace, LegacyWorkspaceTabId, WorkspaceTabId } from '../types/build'
import { executionSystemToBlueprint } from './blueprintAdapter'
import { computeBuildScores } from './buildScores'
import { computeDailyCommand } from './dailyCommand'
import { modeToStage } from './buildStages'

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48) || 'build'
}

function defaultLaunchChecklist() {
  return [
    { id: 'lc-1', label: 'Landing page live', done: false },
    { id: 'lc-2', label: 'Waitlist or signup working', done: false },
    { id: 'lc-3', label: 'First 10 users identified', done: false },
    { id: 'lc-4', label: 'Launch post drafted', done: false },
    { id: 'lc-5', label: 'DM outreach list ready', done: false },
    { id: 'lc-6', label: 'Product Hunt tagline ready', done: false },
    { id: 'lc-7', label: 'Post-launch feedback questions written', done: false },
  ]
}

function defaultWorkspace(partial: BuildWorkspace, build: Build): BuildWorkspace {
  const stage: BuildStage = partial.stage ?? modeToStage(partial.currentMode ?? 'build')
  const merged: BuildWorkspace = {
    currentMode: partial.currentMode ?? 'build',
    stage,
    buildReadiness: partial.buildReadiness ?? 0,
    launchReadiness: partial.launchReadiness ?? 0,
    currentObjective: partial.currentObjective ?? 'Define your next milestone.',
    nextAction: partial.nextAction ?? 'Open Ask EXIST for guidance.',
    blockers: partial.blockers ?? [],
    recentDecision: partial.recentDecision ?? '',
    momentum: partial.momentum ?? 'Getting started',
    scores: partial.scores ?? {
      clarity: 0,
      scopeControl: 0,
      shippingMomentum: 0,
      feedbackStrength: 0,
      launchReadiness: 0,
    },
    dailyCommand: partial.dailyCommand ?? {
      buildAction: '',
      feedbackAction: '',
      publicAction: '',
    },
    github: partial.github ?? { status: 'disconnected' },
    publicMeta: partial.publicMeta ?? {
      isPublic: false,
      slug: slugify(build.name),
      problem: build.executionSystem?.product?.coreProblem ?? build.originalIdea,
      tagline: build.executionSystem?.launch?.positioning ?? build.name,
      category: 'SaaS',
      followerCount: 0,
      waitlistCount: 0,
      feedbackWanted: false,
      roadmap: build.executionSystem?.build?.featureMap?.slice(0, 4) ?? [],
    },
    launchChecklist: partial.launchChecklist?.length ? partial.launchChecklist : defaultLaunchChecklist(),
    sessions: partial.sessions ?? [],
    scope: partial.scope ?? { v1: [], later: [], killed: [] },
    decisions: partial.decisions ?? [],
    feedback: partial.feedback ?? [],
    changelog: partial.changelog ?? [],
    studio: partial.studio,
  }

  merged.scores = computeBuildScores({ ...build, workspace: merged })
  merged.dailyCommand = computeDailyCommand({ ...build, workspace: merged })

  if (merged.github.status === 'connected' && !merged.github.repoUrl && merged.github.repoName) {
    merged.github.repoUrl = `https://github.com/exist-builds/${merged.github.repoName}`
  }

  return merged
}

export function normalizeBuild(build: Build): Build {
  const blueprint = build.blueprint ?? executionSystemToBlueprint(build.executionSystem)
  const workspace = defaultWorkspace(build.workspace, build)
  return {
    ...build,
    blueprint,
    workspace: {
      ...workspace,
      buildReadiness: blueprint.clarity_score,
      launchReadiness: blueprint.launch_readiness_score,
    },
    updatedAt: build.updatedAt,
  }
}

export function normalizeBuilds(builds: Build[]): Build[] {
  return builds.map(normalizeBuild)
}

const LEGACY_TAB_MAP: Record<LegacyWorkspaceTabId, WorkspaceTabId> = {
  decisions: 'settings',
  buildPack: 'settings',
  changelog: 'updates',
}

export function resolveWorkspaceTab(tab: string | null): WorkspaceTabId {
  const valid: WorkspaceTabId[] = [
    'overview',
    'askExist',
    'sessions',
    'scope',
    'github',
    'feedback',
    'updates',
    'launch',
    'settings',
  ]
  if (tab && valid.includes(tab as WorkspaceTabId)) return tab as WorkspaceTabId
  if (tab && tab in LEGACY_TAB_MAP) return LEGACY_TAB_MAP[tab as LegacyWorkspaceTabId]
  return 'overview'
}

export { slugify }
