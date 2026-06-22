import type { Build } from '../types/build'
import type { BuildConfig } from '../types/buildConfig'
import type { ExecutionSystem } from '../types/executionSystem'
import type { GitHubConnection, StudioRepoConnection } from '../types/github'
import { createBuildFromSystem } from './createBuildFromSystem'
import { studioAfterRepoConnect } from './githubStudioState'

function minimalExecutionSystem(projectName: string, idea: string): ExecutionSystem {
  const cleanName = projectName.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  return {
    projectName: cleanName,
    originalIdea: idea,
    whatYoureBuilding: idea,
    smallestRealVersion: ['Core screens working', 'Auth if needed', 'Polish and launch prep'],
    nextActions: ['Review imported code in Studio', 'Improve the main screen', 'Connect deploy when ready'],
    product: {
      thesis: idea,
      targetUser: 'Users of this product',
      coreProblem: idea,
      coreLoop: 'Open app → complete main action → return',
    },
    build: {
      featureMap: ['Home', 'Core flow', 'Settings'],
      screens: ['Home', 'Dashboard'],
      dataModel: ['users'],
      buildOrder: ['Review existing code', 'Improve UX', 'Ship'],
    },
    launch: {
      positioning: cleanName,
      firstUsers: 'Early adopters from your network',
      channels: ['Direct outreach'],
      firstLaunchPost: `Continuing work on ${cleanName}.`,
    },
    risks: {
      weakAssumptions: ['Imported code may need refactoring'],
      whyItCouldFail: ['Scope creep while improving'],
      validateFirst: ['Does the core flow work end-to-end?'],
    },
    aiBuildPack: {
      projectContext: idea,
      productRequirements: ['Keep working code', 'Improve design and UX', 'Stay shippable'],
      buildSequence: ['Audit imported files', 'Improve main pages', 'Fix blockers'],
      implementationRules: ['Edit real project files', 'Prefer small safe changes'],
      firstInstruction: `Continue building ${cleanName}. ${idea}`,
      testingChecklist: ['Preview loads', 'Main route works', 'Mobile layout OK'],
    },
  }
}

export function createBuildFromRepo(
  repoConnection: StudioRepoConnection,
  githubConnection: GitHubConnection,
  userId: string,
  options: { note?: string; buildConfig?: BuildConfig },
): Build {
  const repo = repoConnection.repo
  const idea =
    options.note?.trim() ||
    repo.description?.trim() ||
    `Continue building ${repo.fullName} — imported from GitHub.`

  const buildConfig: BuildConfig = {
    productType: options.buildConfig?.productType ?? 'saas',
    country: options.buildConfig?.country ?? 'United States',
    market: options.buildConfig?.market ?? repo.description ?? repo.name,
    language: options.buildConfig?.language ?? 'Spanish',
    currency: options.buildConfig?.currency ?? 'USD',
    modules: options.buildConfig?.modules ?? ['Auth & accounts'],
    stack: options.buildConfig?.stack ?? ['Next.js + Supabase'],
    source: 'existing_repo',
    repo: {
      owner: repo.owner,
      name: repo.name,
      fullName: repo.fullName,
      defaultBranch: repo.defaultBranch,
    },
  }

  const system = minimalExecutionSystem(repo.name, idea)
  const build = createBuildFromSystem(system, userId, crypto.randomUUID(), { buildConfig })
  const studio = build.workspace.studio

  if (studio) {
    build.workspace.studio = {
      ...studio,
      ...studioAfterRepoConnect(repoConnection, githubConnection),
      githubConnection,
    }
    build.workspace.github = {
      status: 'connected',
      repoName: repo.name,
      repoUrl: repo.url,
      visibility: repo.visibility,
    }
    build.workspace.blockers = build.workspace.blockers.filter((b) => !b.toLowerCase().includes('github'))
  }

  return build
}
