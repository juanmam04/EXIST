import type { UserPlan } from '../types/build'
import type { ProfilePlan } from '../types/profile'

export const PLAN_LIMITS = {
  free: { maxBuilds: 1, maxSessions: 1 },
  builder: { maxBuilds: 1, maxSessions: Infinity },
  studio: { maxBuilds: 3, maxSessions: Infinity },
} as const

export type PlanLimitOptions = {
  isAdmin?: boolean
}

export function hasUnlimitedAccess(options?: PlanLimitOptions): boolean {
  return options?.isAdmin === true
}

export function getUserPlan(
  plan?: ProfilePlan | UserPlan,
  options?: PlanLimitOptions,
): UserPlan {
  if (hasUnlimitedAccess(options)) return 'studio'
  if (plan === 'builder') return 'builder'
  if (plan === 'studio') return 'studio'
  return 'free'
}

export function canCreateBuild(
  builds: { workspace: { currentMode: string } }[],
  plan: UserPlan = 'free',
  options?: PlanLimitOptions,
): boolean {
  if (hasUnlimitedAccess(options)) return true
  const limit = PLAN_LIMITS[plan]?.maxBuilds ?? PLAN_LIMITS.free.maxBuilds
  return builds.length < limit
}

export function canAddSession(
  build: { workspace: { sessions: unknown[] } },
  plan: UserPlan = 'free',
  options?: PlanLimitOptions,
): boolean {
  if (hasUnlimitedAccess(options)) return true
  const max = PLAN_LIMITS[plan]?.maxSessions ?? PLAN_LIMITS.free.maxSessions
  return build.workspace.sessions.length < max
}

/** Build Studio access — beta: allow all; admins always */
export function canAccessBuildStudio(
  plan: UserPlan = 'free',
  options?: PlanLimitOptions,
): boolean {
  if (hasUnlimitedAccess(options)) return true
  void plan
  return true
}
