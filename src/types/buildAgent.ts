import type { StudioBlock, StudioTheme } from './studio'

export type ImageIntent =
  | 'design-reference'
  | 'wireframe-sketch'
  | 'bug-screenshot'
  | 'existing-app-screenshot'
  | 'logo-brand'
  | 'product-content'
  | 'competitor-reference'
  | 'unknown'

export type AffectedArea = 'UI' | 'Theme' | 'Home page' | 'Components' | 'Modules' | 'Env' | 'Data' | 'Git' | 'Auth' | 'Payments' | 'Admin'

export interface StudioChatImage {
  id: string
  name: string
  dataUrl: string
  width?: number
  height?: number
}

export interface VisualStyleExtraction {
  primaryColors: string[]
  accentColors: string[]
  backgroundStyle: StudioTheme['backgroundStyle']
  borderRadius: StudioTheme['borderRadius']
  cardStyle: StudioTheme['cardStyle']
  buttonStyle: StudioTheme['buttonStyle']
  typographyFeel: string
  layoutDensity: StudioTheme['layoutDensity']
  mood: StudioTheme['mood']
  layoutPatterns: string[]
  componentShapes: string[]
}

export interface LayoutStructureExtraction {
  sections: string[]
  components: string[]
  navigationStyle?: string
  heroStyle?: string
}

export interface ImageAnalysisResult {
  imageId: string
  imageName: string
  intent: ImageIntent
  confidence: number
  summary: string
  visualStyle?: VisualStyleExtraction
  layout?: LayoutStructureExtraction
  detectedIssue?: string
}

export interface DesignChangePlan {
  understanding: string
  changes: string[]
  humanChanges: string[]
  affectedAreas: AffectedArea[]
  affectedFiles: string[]
  themePatch?: Partial<StudioTheme>
  blockPatches?: Array<{ action: 'add' | 'update' | 'fix'; blockType?: StudioBlock['type']; details: string }>
  moduleAdds?: string[]
  envVarAdds?: Array<{ key: string; description: string; simpleExplanation: string; category: StudioEnvVar['category'] }>
  externalSetupAdds?: Array<{ title: string; simpleExplanation: string; whyNeeded: string; category: string }>
  launchBlockerAdds?: string[]
  mobileFixes?: string[]
  fileWrites?: Array<{ path: string; content: string }>
  nextSteps?: string[]
}

export type BuildAgentPlanStatus = 'pending' | 'applied' | 'cancelled' | 'adjusted'

export interface BuildAgentPlan {
  id: string
  understanding: string
  friendlySummary: string
  changes: string[]
  humanChanges: string[]
  affectedAreas: AffectedArea[]
  affectedFiles: string[]
  fileDiffs: FileDiff[]
  nextSteps: string[]
  status: BuildAgentPlanStatus
  imageAnalysis?: ImageAnalysisResult[]
  designPlan?: DesignChangePlan
  createdAt: string
}

export interface BuildAgentMessage {
  id: string
  role: 'user' | 'agent' | 'system'
  content: string
  images?: StudioChatImage[]
  plan?: BuildAgentPlan
  createdAt: string
}

export interface StudioEnvVar {
  key: string
  description: string
  simpleExplanation: string
  required: boolean
  configured: boolean
  category: 'auth' | 'payments' | 'database' | 'general'
}

export interface ExternalSetupItem {
  id: string
  title: string
  simpleExplanation: string
  whyNeeded: string
  canSkip: boolean
  canDoLater: boolean
  status: 'pending' | 'in-progress' | 'done' | 'skipped'
  category: string
}

export interface StudioChangeEntry {
  id: string
  summary: string
  friendlySummary: string
  areas: AffectedArea[]
  affectedFiles: string[]
  fileDiffs: FileDiff[]
  createdAt: string
  versionId?: string
  versionLabel?: string
}

export interface StudioActivityEntry {
  id: string
  type: 'command' | 'apply' | 'version' | 'restore' | 'git' | 'error-fix' | 'image-analysis'
  message: string
  createdAt: string
}

export interface StudioGitStatus {
  synced: boolean
  branch?: string
  lastCommitMessage?: string
  pendingChanges: number
  prStatus?: 'none' | 'draft' | 'open' | 'merged'
  prUrl?: string
}

export interface VirtualProjectFile {
  path: string
  content: string
  updatedAt: string
}

export interface FileDiffLine {
  type: 'add' | 'remove' | 'context'
  content: string
  line?: number
}

export interface FileDiff {
  path: string
  before: string
  after: string
  lines: FileDiffLine[]
}

export interface StudioUndoSnapshot {
  versionId: string
  versionNumber: number
  files: VirtualProjectFile[]
  theme: StudioTheme
  blocks: StudioBlock[]
  modules: string[]
}

export interface LaunchBlocker {
  id: string
  label: string
  simpleExplanation: string
  resolved: boolean
  category: 'env' | 'payments' | 'auth' | 'deploy' | 'legal' | 'other'
}

export interface BuildContext {
  buildId: string
  buildName: string
  originalIdea: string
  productType?: string
  modules?: string[]
  stack?: string[]
}

export interface BuilderToolResult<T = unknown> {
  ok: boolean
  data?: T
  error?: string
}

export interface PullRequestData {
  title: string
  body: string
  branch: string
}

export interface CommitData {
  message: string
  files: string[]
}
