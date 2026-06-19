import type { Build } from '../../types/build'
import type {
  GeneratedApp,
  StudioChange,
  StudioChatSuggestion,
  StudioIntent,
  StudioMessage,
  StudioState,
} from '../../types/studio'
import type { BuildPlan } from '../buildEngine/types'
import type { ProductBrief } from './productBrain'

export type BuilderResultType =
  | 'applied_change'
  | 'proposed_change'
  | 'clarification_needed'
  | 'data_detected'
  | 'unsupported'
  | 'informational_answer'

export interface BuilderAction {
  id: string
  label: string
  command: string
}

export interface BuilderActivityStep {
  id: string
  label: string
  description: string
}

export interface BuilderTarget {
  screen: string
  pagePath: string
  pageTitle?: string
}

export interface BuilderContext {
  buildId: string
  build: Build
  buildName: string
  originalIdea: string
  productBrief: ProductBrief
  studio: Pick<
    StudioState,
    | 'previewRoute'
    | 'appState'
    | 'versions'
    | 'messages'
    | 'githubConnection'
    | 'buildMode'
    | 'gitSync'
    | 'previewContext'
    | 'conversationMemory'
  >
  previewRoute: string
  pageIds: string[]
  hasCurrentPage: boolean
  hasProjectFiles: boolean
  recentMessages: StudioMessage[]
  lastAppliedVersionId?: string
}

export interface BuilderResult {
  type: BuilderResultType
  language: 'es' | 'en'
  intent?: StudioIntent | string
  target?: BuilderTarget
  summary: string
  assistantMessage: string
  actions?: BuilderAction[]
  changes?: StudioChange[]
  versionCreated?: boolean
  previewUpdated?: boolean
  activity?: BuilderActivityStep[]
  gitStatusUpdate?: 'unsynced' | 'none'
  errors?: string[]
  plan?: BuildPlan
  suggestions?: StudioChatSuggestion[]
  readOnly?: boolean
}

export interface BuilderMessageInput {
  buildId: string
  message: string
  build: Build
  studio: Pick<
    StudioState,
    | 'previewRoute'
    | 'appState'
    | 'versions'
    | 'messages'
    | 'githubConnection'
    | 'buildMode'
    | 'gitSync'
    | 'previewContext'
    | 'conversationMemory'
  >
  recentMessages?: StudioMessage[]
}

export interface BuilderApplyInput {
  buildId: string
  plan: BuildPlan
  beforeAppState: GeneratedApp
  build: Build
}

export interface BuilderApplyResult {
  applied: boolean
  previewUpdated: boolean
  changedFiles: string[]
  appState: GeneratedApp
  changes: { label: string; area: StudioChange['area']; filePath?: string }[]
  snapshotId: string
  humanSummary: string[]
}
