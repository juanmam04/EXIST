import type { BuildConfig } from './buildConfig'
import type { ExecutionSystem } from './executionSystem'
import type { ExecutionBlueprint } from './executionBlueprint'
import type { StudioState } from './studio'

export type BuildMode = 'idea' | 'build' | 'launch' | 'iterate'
export type BuildStage = 'thinking' | 'building' | 'testing' | 'launching' | 'iterating' | 'launched'
export type SessionStatus = 'not_started' | 'in_progress' | 'done'
export type UserPlan = 'free' | 'builder' | 'studio'

export type WorkspaceTabId =
  | 'overview'
  | 'askExist'
  | 'sessions'
  | 'scope'
  | 'github'
  | 'feedback'
  | 'updates'
  | 'launch'
  | 'settings'

/** @deprecated Legacy tab ids — mapped in normalizeBuild / workspace routing */
export type LegacyWorkspaceTabId = 'decisions' | 'buildPack' | 'changelog'

export interface BuildSession {
  id: string
  number: number
  title: string
  goal: string
  whatToBuild: string
  whatNotToBuild: string
  aiInstruction: string
  checklist: string[]
  doneCriteria: string
  notes: string
  status: SessionStatus
}

export interface ScopeItem {
  id: string
  text: string
}

export interface Decision {
  id: string
  text: string
  createdAt: string
}

export interface FeedbackItem {
  id: string
  raw: string
  insight: string
  recommendedTask: string
  copyChange: string
  priority: 'low' | 'medium' | 'high'
  createdAt: string
  scopeItem?: string
  githubIssueMock?: string
  nextSessionHint?: string
}

export interface ChangelogEntry {
  id: string
  date: string
  whatChanged: string
  relatedSession?: number
  publicUpdate: string
}

export interface BuildScores {
  clarity: number
  scopeControl: number
  shippingMomentum: number
  feedbackStrength: number
  launchReadiness: number
}

export interface DailyBuildCommand {
  buildAction: string
  feedbackAction: string
  publicAction: string
}

export interface GitHubConnection {
  status: 'skipped' | 'disconnected' | 'connected' | 'creating'
  repoName?: string
  repoUrl?: string
  visibility?: 'public' | 'private'
  includeReadme?: boolean
  includeV1Issues?: boolean
  includeLabels?: boolean
  includeMilestone?: boolean
}

export interface PublicBuildMeta {
  isPublic: boolean
  slug: string
  problem: string
  tagline: string
  category: string
  followerCount: number
  waitlistCount: number
  feedbackWanted: boolean
  demoUrl?: string
  roadmap: string[]
}

export interface LaunchChecklistItem {
  id: string
  label: string
  done: boolean
}

export interface BuildWorkspace {
  currentMode: BuildMode
  stage: BuildStage
  buildReadiness: number
  launchReadiness: number
  currentObjective: string
  nextAction: string
  blockers: string[]
  recentDecision: string
  momentum: string
  scores: BuildScores
  dailyCommand: DailyBuildCommand
  github: GitHubConnection
  publicMeta: PublicBuildMeta
  launchChecklist: LaunchChecklistItem[]
  sessions: BuildSession[]
  scope: { v1: ScopeItem[]; later: ScopeItem[]; killed: ScopeItem[] }
  decisions: Decision[]
  feedback: FeedbackItem[]
  changelog: ChangelogEntry[]
  studio?: StudioState
}

export interface Build {
  id: string
  userId: string
  name: string
  originalIdea: string
  ideaId?: string
  buildConfig?: BuildConfig
  createdAt: string
  updatedAt: string
  blueprint?: ExecutionBlueprint
  executionSystem: ExecutionSystem
  workspace: BuildWorkspace
}
