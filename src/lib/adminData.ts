import type { Build } from '../types/build'
import type { Idea } from '../types/idea'
import type { User } from '../types/user'
import type {
  AdminActivityEvent,
  AdminFeedbackEntry,
  AdminMetrics,
  AdminUserRow,
  AdminWaitlistEntry,
} from '../types/admin'
import { getUserPlan } from './planLimits'
import { loadBuilds, loadUser } from './storage'
import {
  getAdminMetricsStore,
  loadActivityLog,
  loadAdminFeedback,
  loadDisabledUserIds,
  loadUserPlanOverrides,
  loadUserRoleOverrides,
  loadWaitlistEntries,
} from './adminStorage'
import {
  MOCK_ACTIVITY,
  MOCK_BUILDS,
  MOCK_FEEDBACK,
  MOCK_USERS,
  MOCK_WAITLIST,
} from './adminMockData'
import {
  countIdeasByStatus,
  getFeaturedBuildIds,
  getFeedbackWantedBuilds,
  getLaunchedBuilds,
  getLaunchingBuilds,
  getPublicBuilds,
  loadAllIdeas,
} from './adminPlatform'

export interface AdminDbProfile {
  id: string
  email: string | null
  full_name: string | null
  role: string
  plan: string
  created_at?: string
  updated_at?: string
}

function isToday(iso: string): boolean {
  const d = new Date(iso)
  const now = new Date()
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  )
}

interface UserBuildStats {
  builds: number
  sessions: number
  joined: string
  lastActive: string
}

function buildStatsByUserId(builds: Build[]): Map<string, UserBuildStats> {
  const map = new Map<string, UserBuildStats>()
  for (const b of builds) {
    const existing = map.get(b.userId)
    if (!existing) {
      map.set(b.userId, {
        builds: 1,
        sessions: b.workspace.sessions.length,
        joined: b.createdAt,
        lastActive: b.updatedAt,
      })
      continue
    }
    existing.builds += 1
    existing.sessions += b.workspace.sessions.length
    if (b.createdAt < existing.joined) existing.joined = b.createdAt
    if (b.updatedAt > existing.lastActive) existing.lastActive = b.updatedAt
  }
  return map
}

function usersFromDbProfiles(profiles: AdminDbProfile[], builds: Build[]): AdminUserRow[] {
  const stats = buildStatsByUserId(builds)
  return profiles.map((p) => {
    const s = stats.get(p.id)
    const created = p.created_at ?? new Date().toISOString()
    const updated = p.updated_at ?? created
    return {
      id: p.id,
      name: p.full_name?.trim() || p.email?.split('@')[0] || 'User',
      email: p.email ?? '—',
      plan: (p.plan as AdminUserRow['plan']) || 'free',
      role: p.role === 'admin' ? 'admin' : 'user',
      builds: s?.builds ?? 0,
      sessions: s?.sessions ?? 0,
      joined: s?.joined ?? created,
      lastActive: s?.lastActive ?? updated,
      waitlist: '—',
    }
  })
}

function usersFromBuilds(builds: Build[], currentUser: User | null): AdminUserRow[] {
  const byUser = new Map<string, Build[]>()
  for (const b of builds) {
    const list = byUser.get(b.userId) ?? []
    list.push(b)
    byUser.set(b.userId, list)
  }

  const rows: AdminUserRow[] = []

  if (currentUser && !byUser.has(currentUser.id)) {
    byUser.set(currentUser.id, [])
  }

  for (const [userId, userBuilds] of byUser) {
    const sessions = userBuilds.reduce((n, b) => n + b.workspace.sessions.length, 0)
    const lastActive = userBuilds.reduce(
      (max, b) => (b.updatedAt > max ? b.updatedAt : max),
      currentUser?.id === userId ? currentUser.createdAt : userBuilds[0]?.createdAt ?? '',
    )
    const joined =
      userBuilds.reduce(
        (min, b) => (b.createdAt < min ? b.createdAt : min),
        userBuilds[0]?.createdAt ?? currentUser?.createdAt ?? new Date().toISOString(),
      ) || currentUser?.createdAt || new Date().toISOString()

    const isCurrent = currentUser?.id === userId
    rows.push({
      id: userId,
      name: isCurrent ? currentUser!.name : `User ${userId.slice(0, 6)}`,
      email: isCurrent ? currentUser!.email : `${userId.slice(0, 8)}@local.exist`,
      plan: getUserPlan(),
      builds: userBuilds.length,
      sessions,
      joined,
      lastActive: lastActive || joined,
      waitlist: '—',
    })
  }

  return rows
}

function feedbackFromBuilds(builds: Build[], users: AdminUserRow[]): AdminFeedbackEntry[] {
  const userById = new Map(users.map((u) => [u.id, u]))
  const entries: AdminFeedbackEntry[] = []

  for (const build of builds) {
    const owner = userById.get(build.userId)
    for (const fb of build.workspace.feedback) {
      entries.push({
        id: fb.id,
        userId: build.userId,
        userName: owner?.name ?? 'Unknown',
        userEmail: owner?.email ?? '—',
        buildId: build.id,
        buildName: build.name,
        type: 'feedback',
        message: fb.raw,
        createdAt: fb.createdAt,
        status: 'new',
      })
    }
  }

  return entries
}

function mergeWaitlist(stored: AdminWaitlistEntry[]): AdminWaitlistEntry[] {
  const seen = new Set(stored.map((e) => `${e.email}:${e.plan}`))
  const merged = [...stored]
  for (const m of MOCK_WAITLIST) {
    const key = `${m.email}:${m.plan}`
    if (!seen.has(key)) merged.push(m)
  }
  return merged.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

function applyUserOverrides(
  users: AdminUserRow[],
  dbProfiles: AdminDbProfile[],
): AdminUserRow[] {
  const dbRoles = Object.fromEntries(
    dbProfiles.map((p) => [p.id, p.role === 'admin' ? 'admin' : 'user'] as const),
  ) as Record<string, 'admin' | 'user'>

  const waitlist = mergeWaitlist(loadWaitlistEntries())
  const waitlistByEmail = new Map<string, string>()
  const planOverrides = loadUserPlanOverrides()
  const roleOverrides = loadUserRoleOverrides()
  const disabledIds = new Set(loadDisabledUserIds())

  for (const w of waitlist) {
    const label = w.plan === 'builder' ? 'Builder' : 'Studio'
    waitlistByEmail.set(w.email.toLowerCase(), label)
  }

  const byId = new Map(users.map((u) => [u.id, u]))

  for (const mock of MOCK_USERS) {
    const existing = byId.get(mock.id)
    if (existing) {
      byId.set(mock.id, {
        ...existing,
        name: mock.name,
        email: mock.email,
        plan: mock.plan,
        builds: Math.max(existing.builds, mock.builds),
        sessions: Math.max(existing.sessions, mock.sessions),
        waitlist: mock.waitlist,
      })
      continue
    }
    if (dbProfiles.length > 0) continue
    const emailTaken = [...byId.values()].some(
      (u) => u.email.toLowerCase() === mock.email.toLowerCase(),
    )
    if (!emailTaken) byId.set(mock.id, { ...mock })
  }

  return [...byId.values()]
    .map((u) => ({
      ...u,
      plan: (planOverrides[u.id] as AdminUserRow['plan']) ?? u.plan,
      role: roleOverrides[u.id] ?? dbRoles[u.id] ?? u.role ?? 'user',
      waitlist: waitlistByEmail.get(u.email.toLowerCase()) ?? u.waitlist,
      disabled: disabledIds.has(u.id),
    }))
    .sort((a, b) => b.lastActive.localeCompare(a.lastActive))
}

function mergeActivity(stored: AdminActivityEvent[]): AdminActivityEvent[] {
  const ids = new Set(stored.map((e) => e.id))
  const merged = [...stored]
  for (const m of MOCK_ACTIVITY) {
    if (!ids.has(m.id)) merged.push(m)
  }
  return merged.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 30)
}

function mergeFeedback(stored: AdminFeedbackEntry[], fromBuilds: AdminFeedbackEntry[]): AdminFeedbackEntry[] {
  const ids = new Set(stored.map((e) => e.id))
  const merged = [...stored, ...fromBuilds]
  for (const m of MOCK_FEEDBACK) {
    if (!ids.has(m.id)) merged.push(m)
  }
  return merged.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export interface AdminDataSnapshot {
  builds: Build[]
  ideas: Idea[]
  users: AdminUserRow[]
  waitlist: AdminWaitlistEntry[]
  feedback: AdminFeedbackEntry[]
  activity: AdminActivityEvent[]
  metrics: AdminMetrics
  ideaCounts: ReturnType<typeof countIdeasByStatus>
}

export function getAdminDataSnapshot(dbProfiles: AdminDbProfile[] = []): AdminDataSnapshot {
  const realBuilds = loadBuilds()
  const hasDbUsers = dbProfiles.length > 0
  const useMockBuilds = realBuilds.length === 0 && !hasDbUsers
  const builds = realBuilds.length > 0 ? realBuilds : useMockBuilds ? MOCK_BUILDS : realBuilds

  const baseUsers = hasDbUsers
    ? usersFromDbProfiles(dbProfiles, builds)
    : usersFromBuilds(builds, loadUser())

  const users = applyUserOverrides(baseUsers, dbProfiles)
  const waitlist = mergeWaitlist(loadWaitlistEntries())
  const feedback = mergeFeedback(loadAdminFeedback(), feedbackFromBuilds(builds, users))
  const activity = mergeActivity(loadActivityLog())
  const m = getAdminMetricsStore()

  const buildsToday = builds.filter((b) => isToday(b.createdAt)).length
  const activeBuilds = builds.filter((b) => b.workspace.currentMode !== 'idea').length
  const freeUsers = users.filter((u) => u.plan === 'free').length
  const ideas = loadAllIdeas()
  const ideaCounts = countIdeasByStatus(ideas)
  const publicBuilds = getPublicBuilds(builds)
  const featuredIds = getFeaturedBuildIds()

  return {
    builds,
    ideas,
    users,
    waitlist,
    feedback,
    activity,
    ideaCounts,
    metrics: {
      totalUsers: users.length,
      totalBuilds: builds.length,
      buildsToday,
      activeBuilds,
      freeUsers,
      builderWaitlist: waitlist.filter((w) => w.plan === 'builder').length,
      studioWaitlist: waitlist.filter((w) => w.plan === 'studio').length,
      upgradeModalViews: m.upgradeModalViews,
      upgradeModalClicks: m.upgradeModalClicks,
      askExistMessages: m.askExistMessages,
      totalIdeas: ideas.filter((i) => i.status !== 'archived').length,
      ideasReadyToBuild: ideaCounts.readyToBuild,
      ideasConverted: ideaCounts.converted,
      publicBuilds: publicBuilds.length,
      featuredBuilds: featuredIds.length,
      launchingBuilds: getLaunchingBuilds(builds).length,
      launchedBuilds: getLaunchedBuilds(builds).length,
      feedbackWantedBuilds: getFeedbackWantedBuilds(builds).length,
    },
  }
}

export function getBuildOwnerEmail(build: Build, users: AdminUserRow[]): string {
  return users.find((u) => u.id === build.userId)?.email ?? build.userId.slice(0, 8)
}

export function getBuildOwnerName(build: Build, users: AdminUserRow[]): string {
  return users.find((u) => u.id === build.userId)?.name ?? 'Unknown'
}
