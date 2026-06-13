import type { UserPlan } from '../types/build'
import type { ProfilePlan } from '../types/profile'

export const PLAN_LIMITS = {
  free: { maxBuilds: 1, maxSessions: 1 },
  builder: { maxBuilds: 1, maxSessions: Infinity },
  studio: { maxBuilds: 3, maxSessions: Infinity },
} as const

export function getUserPlan(plan?: ProfilePlan | UserPlan): UserPlan {
  if (plan === 'builder') return 'builder'
  return 'free'
}

export function canCreateBuild(
  builds: { workspace: { currentMode: string } }[],
  plan: UserPlan = 'free',
): boolean {
  const limit = PLAN_LIMITS[plan]?.maxBuilds ?? PLAN_LIMITS.free.maxBuilds
  return builds.length < limit
}

export function canAddSession(
  build: { workspace: { sessions: unknown[] } },
  plan: UserPlan = 'free',
): boolean {
  const max = PLAN_LIMITS[plan]?.maxSessions ?? PLAN_LIMITS.free.maxSessions
  return build.workspace.sessions.length < max
}

/** Build Studio access — beta: allow all; set strict gating when billing launches */
export function canAccessBuildStudio(plan: UserPlan = 'free'): boolean {
  void plan
  return true
}
