import type { Build, UserPlan } from '../types/build'

export const PLAN_LIMITS = {
  free: { maxBuilds: 1, maxSessions: 1 },
  builder: { maxBuilds: 1, maxSessions: Infinity },
} as const

export function getUserPlan(): UserPlan {
  return 'free'
}

export function canCreateBuild(builds: Build[], plan: UserPlan = getUserPlan()): boolean {
  const limit = PLAN_LIMITS[plan].maxBuilds
  const activeBuilds = builds.filter((b) => b.workspace.currentMode !== 'iterate' || true)
  return activeBuilds.length < limit
}

export function canAddSession(build: Build, plan: UserPlan = getUserPlan()): boolean {
  return build.workspace.sessions.length < PLAN_LIMITS[plan].maxSessions
}
