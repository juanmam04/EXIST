import type { StudioIntent } from '../../types/studio'
import type { ChangeArea } from '../../types/studio'
import type { ExternalSetupItem, StudioEnvVar } from '../../types/studio'
import type { GeneratedApp } from '../../types/studio'

export type EngineIntent = StudioIntent | 'email_or_contact' | 'url' | 'unclear' | 'change_copy' | 'llm_agent'

export type FileOperationType = 'create' | 'update' | 'delete'

export interface FileOperation {
  type: FileOperationType
  path: string
  description: string
  beforeContent?: string
  afterContent: string
}

export interface BuildPlan {
  id: string
  intent: EngineIntent
  title: string
  summary: string
  affectedAreas: ChangeArea[]
  fileOperations: FileOperation[]
  requiresConfirmation: boolean
  canAutoApply: boolean
  readOnly: boolean
  riskLevel: 'low' | 'medium' | 'high'
  command: string
  language: 'es' | 'en'
  accentColor?: string
  backgroundColor?: string
  screen?: string
}

export interface EngineApplyResult {
  applied: boolean
  changedFiles: string[]
  plan: BuildPlan
  appState: GeneratedApp
  envVars: StudioEnvVar[]
  externalSetup: ExternalSetupItem[]
  changes: { label: string; area: ChangeArea; filePath?: string }[]
  snapshotId: string
  humanSummary: string[]
}

export interface EnginePromptResult {
  outcome: 'proposed' | 'clarification' | 'data_detected' | 'info' | 'read_only' | 'failed_to_apply'
  message: string
  plan?: BuildPlan
  suggestions?: { id: string; label: string; command: string }[]
}

export interface ProjectInspection {
  fileCount: number
  paths: string[]
  hasAppConfig: boolean
  hasHome: boolean
  configAccentColor?: string
}

export interface GitChangeSet {
  versionId: string
  command: string
  intent: EngineIntent
  changedFiles: string[]
  commitMessage: string
  prBody: string
}
