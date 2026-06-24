import type { Build, BuildSession, BuildWorkspace, Decision, ScopeItem } from '../types/build'
import type { BuildConfig } from '../types/buildConfig'
import type { ExecutionBlueprint } from '../types/executionBlueprint'
import type { ExecutionSystem } from '../types/executionSystem'
import { blueprintToExecutionSystem, executionSystemToBlueprint } from './blueprintAdapter'
import { createInitialStudio } from './studioEngine'

function scopeItem(text: string): ScopeItem {
  return { id: crypto.randomUUID(), text }
}

function session(partial: Omit<BuildSession, 'id'>): BuildSession {
  return { id: crypto.randomUUID(), ...partial }
}

function stageToWorkspaceStage(stage: ExecutionBlueprint['stage']): BuildWorkspace['stage'] {
  if (stage === 'idea' || stage === 'planning') return 'thinking'
  if (stage === 'launching') return 'launching'
  return 'building'
}

export function createBuildFromBlueprint(
  blueprint: ExecutionBlueprint,
  userId: string,
  id: string = crypto.randomUUID(),
  options?: { ideaId?: string; buildConfig?: BuildConfig },
): Build {
  const system = blueprintToExecutionSystem(blueprint)
  const { build_first, avoid_for_now, later } = blueprint.mvp_scope

  const sessions: BuildSession[] = build_first.slice(0, 3).map((step, index) =>
    session({
      number: index + 1,
      title: step,
      goal: blueprint.next_actions[index] ?? step,
      whatToBuild: step,
      whatNotToBuild: avoid_for_now[index] ?? avoid_for_now[0] ?? 'Scope creep',
      aiInstruction: blueprint.next_actions[index] ?? step,
      checklist: blueprint.next_actions.slice(index, index + 3),
      doneCriteria: blueprint.next_actions[index + 1] ?? 'Milestone complete for a real user.',
      notes: '',
      status: index === 0 ? 'in_progress' : 'not_started',
    }),
  )

  const decisions: Decision[] = blueprint.assumptions.slice(0, 4).map((text) => ({
    id: crypto.randomUUID(),
    text,
    createdAt: new Date().toISOString(),
  }))

  const workspace: BuildWorkspace = {
    currentMode: 'build',
    stage: stageToWorkspaceStage(blueprint.stage),
    buildReadiness: blueprint.clarity_score,
    launchReadiness: blueprint.launch_readiness_score,
    currentObjective: blueprint.next_actions[0] ?? 'Review your Build plan.',
    nextAction: blueprint.next_actions[0] ?? 'Start with the first action.',
    blockers: [blueprint.main_risk],
    recentDecision: blueprint.assumptions[0] ?? '',
    momentum: 'Blueprint ready',
    scores: {
      clarity: blueprint.clarity_score,
      scopeControl: Math.min(100, blueprint.clarity_score + 5),
      shippingMomentum: Math.max(10, blueprint.clarity_score - 25),
      feedbackStrength: 10,
      launchReadiness: blueprint.launch_readiness_score,
    },
    dailyCommand: {
      buildAction: blueprint.next_actions[0] ?? '',
      feedbackAction: blueprint.launch_plan.questions_to_ask[0] ?? '',
      publicAction: blueprint.launch_plan.where_to_post[0] ?? '',
    },
    github: { status: 'disconnected' },
    publicMeta: {
      isPublic: false,
      slug: blueprint.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48),
      problem: blueprint.core_pain,
      tagline: blueprint.positioning.one_liner,
      category: blueprint.positioning.category,
      followerCount: 0,
      waitlistCount: 0,
      feedbackWanted: false,
      roadmap: [...build_first, ...later].slice(0, 4),
    },
    launchChecklist: blueprint.launch_plan.success_metrics.map((label, i) => ({
      id: `lc-${i + 1}`,
      label,
      done: false,
    })),
    sessions,
    scope: {
      v1: build_first.map(scopeItem),
      later: later.map(scopeItem),
      killed: avoid_for_now.map(scopeItem),
    },
    decisions,
    feedback: [],
    changelog: [
      {
        id: crypto.randomUUID(),
        date: new Date().toISOString(),
        whatChanged: 'Execution blueprint generated from idea.',
        publicUpdate: `Started planning ${blueprint.name}.`,
      },
    ],
  }

  const draft: Build = {
    id,
    userId,
    name: blueprint.name,
    originalIdea: blueprint.originalIdea,
    ideaId: options?.ideaId,
    buildConfig: options?.buildConfig,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    blueprint,
    executionSystem: system,
    workspace,
  }

  draft.workspace.studio = createInitialStudio(draft)
  return draft
}

/** @deprecated Use createBuildFromBlueprint — kept for legacy previews */
export function createBuildFromSystem(
  system: ExecutionSystem,
  userId: string,
  id?: string,
  options?: { ideaId?: string; buildConfig?: BuildConfig },
): Build {
  return createBuildFromBlueprint(executionSystemToBlueprint(system), userId, id, options)
}
