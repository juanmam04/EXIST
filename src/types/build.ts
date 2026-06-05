import type { ExecutionSystem } from './executionSystem'

export type BuildMode = 'idea' | 'build' | 'launch' | 'iterate'
export type SessionStatus = 'not_started' | 'in_progress' | 'done'
export type UserPlan = 'free' | 'builder'

export type WorkspaceTabId =
  | 'overview'
  | 'sessions'
  | 'scope'
  | 'decisions'
  | 'buildPack'
  | 'launch'
  | 'feedback'
  | 'changelog'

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
}

export interface ChangelogEntry {
  id: string
  date: string
  whatChanged: string
  relatedSession?: number
  publicUpdate: string
}

export interface BuildWorkspace {
  currentMode: BuildMode
  buildReadiness: number
  launchReadiness: number
  currentObjective: string
  nextAction: string
  blockers: string[]
  recentDecision: string
  sessions: BuildSession[]
  scope: { v1: ScopeItem[]; later: ScopeItem[]; killed: ScopeItem[] }
  decisions: Decision[]
  feedback: FeedbackItem[]
  changelog: ChangelogEntry[]
}

export interface Build {
  id: string
  userId: string
  name: string
  originalIdea: string
  createdAt: string
  updatedAt: string
  executionSystem: ExecutionSystem
  workspace: BuildWorkspace
}
