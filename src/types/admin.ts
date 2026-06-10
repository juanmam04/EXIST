import type { UserPlan } from './build'

export type AdminWaitlistPlan = 'builder' | 'studio'
export type AdminWaitlistSource = 'pricing' | 'upgrade_modal' | 'feature_locked'
export type AdminWaitlistStatus = 'new' | 'contacted'

export interface AdminWaitlistEntry {
  id: string
  email: string
  name?: string
  plan: AdminWaitlistPlan
  source: AdminWaitlistSource
  createdAt: string
  status: AdminWaitlistStatus
}

export type AdminFeedbackType =
  | 'question'
  | 'blocker'
  | 'feedback'
  | 'bug'
  | 'feature_request'

export type AdminFeedbackStatus = 'new' | 'reviewed'

export interface AdminFeedbackEntry {
  id: string
  userId?: string
  userName: string
  userEmail: string
  buildId?: string
  buildName?: string
  type: AdminFeedbackType
  message: string
  createdAt: string
  status: AdminFeedbackStatus
}

export interface AdminActivityEvent {
  id: string
  type:
    | 'build_created'
    | 'build_published'
    | 'idea_saved'
    | 'idea_converted'
    | 'waitlist_joined'
    | 'session_generated'
    | 'ask_exist'
    | 'free_limit_hit'
  label: string
  userEmail?: string
  buildName?: string
  createdAt: string
}

export interface AdminUserRow {
  id: string
  name: string
  email: string
  plan: UserPlan | 'studio'
  builds: number
  sessions: number
  joined: string
  lastActive: string
  waitlist: string
  disabled?: boolean
  role?: 'admin' | 'user'
}

export interface AdminMetrics {
  totalUsers: number
  totalBuilds: number
  buildsToday: number
  activeBuilds: number
  freeUsers: number
  builderWaitlist: number
  studioWaitlist: number
  upgradeModalViews: number
  upgradeModalClicks: number
  askExistMessages: number
  totalIdeas: number
  ideasReadyToBuild: number
  ideasConverted: number
  publicBuilds: number
  featuredBuilds: number
  launchingBuilds: number
  launchedBuilds: number
  feedbackWantedBuilds: number
}

export interface AdminMockLimits {
  free: { buildSnapshots: number; buildSessions: number }
  builder: {
    activeBuilds: number
    sessions: 'unlimited' | number
    decisionMemory: boolean
    scopeControl: boolean
    launchMode: boolean
    feedbackToTasks: boolean
  }
  studio: {
    activeBuilds: number
    advancedVersionHistory: boolean
    publicUpdates: boolean
    advancedExports: boolean
  }
}
