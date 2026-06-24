import type { Build } from '../types/build'
import type { ExecutionBlueprint } from '../types/executionBlueprint'
import { blueprintToExecutionSystem, executionSystemToBlueprint } from './blueprintAdapter'

export function resolveBuildBlueprint(build: Build): ExecutionBlueprint {
  if (build.blueprint) return build.blueprint
  return executionSystemToBlueprint(build.executionSystem)
}

export function syncBuildFromBlueprint(build: Build, blueprint: ExecutionBlueprint): Build {
  return {
    ...build,
    name: blueprint.name,
    originalIdea: blueprint.originalIdea,
    blueprint,
    executionSystem: blueprintToExecutionSystem(blueprint),
    workspace: {
      ...build.workspace,
      buildReadiness: blueprint.clarity_score,
      launchReadiness: blueprint.launch_readiness_score,
      blockers: blueprint.main_risk ? [blueprint.main_risk, ...build.workspace.blockers.filter((b) => b !== blueprint.main_risk)].slice(0, 3) : build.workspace.blockers,
      nextAction: blueprint.next_actions[0] ?? build.workspace.nextAction,
      publicMeta: {
        ...build.workspace.publicMeta,
        tagline: blueprint.positioning.one_liner,
        problem: blueprint.core_pain,
        category: blueprint.positioning.category,
      },
      scope: {
        v1: blueprint.mvp_scope.build_first.map((text) => ({
          id: crypto.randomUUID(),
          text,
        })),
        later: blueprint.mvp_scope.later.map((text) => ({
          id: crypto.randomUUID(),
          text,
        })),
        killed: blueprint.mvp_scope.avoid_for_now.map((text) => ({
          id: crypto.randomUUID(),
          text,
        })),
      },
    },
    updatedAt: new Date().toISOString(),
  }
}
