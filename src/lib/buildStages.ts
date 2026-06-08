import type { Build, BuildStage } from '../types/build'

export const BUILD_STAGES: BuildStage[] = [
  'thinking',
  'building',
  'testing',
  'launching',
  'iterating',
  'launched',
]

export function stageLabel(stage: BuildStage): string {
  const labels: Record<BuildStage, string> = {
    thinking: 'Thinking',
    building: 'Building',
    testing: 'Testing',
    launching: 'Launching',
    iterating: 'Iterating',
    launched: 'Launched',
  }
  return labels[stage]
}

export function modeToStage(mode: Build['workspace']['currentMode']): BuildStage {
  const map: Record<Build['workspace']['currentMode'], BuildStage> = {
    idea: 'thinking',
    build: 'building',
    launch: 'launching',
    iterate: 'iterating',
  }
  return map[mode]
}

export function stageToMode(stage: BuildStage): Build['workspace']['currentMode'] {
  const map: Record<BuildStage, Build['workspace']['currentMode']> = {
    thinking: 'idea',
    building: 'build',
    testing: 'build',
    launching: 'launch',
    iterating: 'iterate',
    launched: 'iterate',
  }
  return map[stage]
}

export function stageRecommendations(stage: BuildStage): string[] {
  const recs: Record<BuildStage, string[]> = {
    thinking: ['Clarify target user', 'Cut weak ideas', 'Define MVP'],
    building: ['Generate build session', 'Connect repo', 'Control scope'],
    testing: ['Collect feedback', 'Invite testers', 'Turn feedback into tasks'],
    launching: ['Prepare launch assets', 'Email waitlist', 'Publish update'],
    iterating: ['Analyze feedback', 'Plan V2', 'Update roadmap'],
    launched: ['Share wins publicly', 'Collect post-launch feedback', 'Plan next iteration'],
  }
  return recs[stage]
}

export function nextStage(stage: BuildStage): BuildStage | null {
  const idx = BUILD_STAGES.indexOf(stage)
  if (idx < 0 || idx >= BUILD_STAGES.length - 1) return null
  return BUILD_STAGES[idx + 1]
}

export function defaultObjective(stage: BuildStage, buildName: string): string {
  const objectives: Record<BuildStage, string> = {
    thinking: 'Pressure-test the idea and pick one angle to own.',
    building: `Build the core flow for ${buildName}.`,
    testing: 'Validate the MVP with real users.',
    launching: `Prepare ${buildName} for public launch.`,
    iterating: 'Improve based on real usage and feedback.',
    launched: 'Maintain momentum and plan the next version.',
  }
  return objectives[stage]
}

export function defaultNextAction(stage: BuildStage): string {
  const actions: Record<BuildStage, string> = {
    thinking: 'Define your target user in one sentence.',
    building: 'Generate Session instructions for your next milestone.',
    testing: 'Invite 3 builders to try the core loop.',
    launching: 'Draft your launch post and waitlist email.',
    iterating: 'Turn top feedback into scope or a session.',
    launched: 'Publish a public update on what shipped.',
  }
  return actions[stage]
}
