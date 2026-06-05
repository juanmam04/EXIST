import type {
  AdminActivityEvent,
  AdminFeedbackEntry,
  AdminMockLimits,
  AdminWaitlistEntry,
  AdminWaitlistPlan,
  AdminWaitlistSource,
} from '../types/admin'
import { DEFAULT_MOCK_LIMITS } from './adminMockData'

const KEYS = {
  metrics: 'exist_admin_metrics',
  waitlist: 'exist_admin_waitlist',
  feedback: 'exist_admin_feedback',
  activity: 'exist_admin_activity',
  limits: 'exist_admin_mock_limits',
  featuredBuilds: 'exist_admin_featured_builds',
  userPlans: 'exist_admin_user_plans',
  disabledUsers: 'exist_admin_disabled_users',
  userRoles: 'exist_admin_user_roles',
} as const

interface AdminMetricsStore {
  upgradeModalViews: number
  upgradeModalClicks: number
  askExistMessages: number
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value))
}

function metricsStore(): AdminMetricsStore {
  return read(KEYS.metrics, {
    upgradeModalViews: 0,
    upgradeModalClicks: 0,
    askExistMessages: 0,
  })
}

export function trackUpgradeModalView() {
  const m = metricsStore()
  m.upgradeModalViews += 1
  write(KEYS.metrics, m)
}

export function trackUpgradeModalClick() {
  const m = metricsStore()
  m.upgradeModalClicks += 1
  write(KEYS.metrics, m)
}

export function trackAskExistMessage() {
  const m = metricsStore()
  m.askExistMessages += 1
  write(KEYS.metrics, m)
}

export function getAdminMetricsStore(): AdminMetricsStore {
  return metricsStore()
}

export function loadWaitlistEntries(): AdminWaitlistEntry[] {
  return read<AdminWaitlistEntry[]>(KEYS.waitlist, [])
}

export function addWaitlistEntry(
  email: string,
  plan: AdminWaitlistPlan,
  source: AdminWaitlistSource,
  name?: string,
): AdminWaitlistEntry {
  const entries = loadWaitlistEntries()
  const existing = entries.find(
    (e) => e.email.toLowerCase() === email.toLowerCase() && e.plan === plan,
  )
  if (existing) return existing

  const entry: AdminWaitlistEntry = {
    id: crypto.randomUUID(),
    email: email.toLowerCase(),
    name,
    plan,
    source,
    createdAt: new Date().toISOString(),
    status: 'new',
  }
  write(KEYS.waitlist, [entry, ...entries])
  logActivity({
    type: 'waitlist_joined',
    label: `Joined ${plan} waitlist`,
    userEmail: email,
  })
  return entry
}

export function updateWaitlistStatus(id: string, status: 'new' | 'contacted') {
  const entries = loadWaitlistEntries().map((e) =>
    e.id === id ? { ...e, status } : e,
  )
  write(KEYS.waitlist, entries)
}

export function loadAdminFeedback(): AdminFeedbackEntry[] {
  return read<AdminFeedbackEntry[]>(KEYS.feedback, [])
}

export function saveAdminFeedback(entries: AdminFeedbackEntry[]) {
  write(KEYS.feedback, entries)
}

export function updateFeedbackStatus(id: string, status: 'new' | 'reviewed') {
  saveAdminFeedback(
    loadAdminFeedback().map((e) => (e.id === id ? { ...e, status } : e)),
  )
}

export function loadActivityLog(): AdminActivityEvent[] {
  return read<AdminActivityEvent[]>(KEYS.activity, [])
}

export function logActivity(
  partial: Omit<AdminActivityEvent, 'id' | 'createdAt'> & { createdAt?: string },
) {
  const event: AdminActivityEvent = {
    id: crypto.randomUUID(),
    createdAt: partial.createdAt ?? new Date().toISOString(),
    type: partial.type,
    label: partial.label,
    userEmail: partial.userEmail,
    buildName: partial.buildName,
  }
  write(KEYS.activity, [event, ...loadActivityLog()].slice(0, 100))
}

export function loadMockLimits(): AdminMockLimits {
  return read(KEYS.limits, DEFAULT_MOCK_LIMITS)
}

export function saveMockLimits(limits: AdminMockLimits) {
  write(KEYS.limits, limits)
}

export function loadFeaturedBuildIds(): string[] {
  return read<string[]>(KEYS.featuredBuilds, [])
}

export function toggleFeaturedBuild(id: string): string[] {
  const current = loadFeaturedBuildIds()
  const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id]
  write(KEYS.featuredBuilds, next)
  return next
}

export function trackFreeLimitHit(email?: string) {
  logActivity({
    type: 'free_limit_hit',
    label: 'User hit Free plan limit',
    userEmail: email,
  })
}

export function loadUserPlanOverrides(): Record<string, string> {
  return read<Record<string, string>>(KEYS.userPlans, {})
}

export function setUserPlanOverride(userId: string, plan: string) {
  const overrides = loadUserPlanOverrides()
  overrides[userId] = plan
  write(KEYS.userPlans, overrides)
}

export function loadDisabledUserIds(): string[] {
  return read<string[]>(KEYS.disabledUsers, [])
}

export function toggleUserDisabled(userId: string): boolean {
  const current = loadDisabledUserIds()
  const disabled = current.includes(userId)
  const next = disabled ? current.filter((id) => id !== userId) : [...current, userId]
  write(KEYS.disabledUsers, next)
  return !disabled
}

export function loadUserRoleOverrides(): Record<string, 'admin' | 'user'> {
  return read<Record<string, 'admin' | 'user'>>(KEYS.userRoles, {})
}

export function setUserRoleOverride(userId: string, role: 'admin' | 'user') {
  const overrides = loadUserRoleOverrides()
  overrides[userId] = role
  write(KEYS.userRoles, overrides)
}
