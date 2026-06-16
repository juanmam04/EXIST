import type {
  BuildAgentMessage,
  ExternalSetupItem,
  LaunchBlocker,
  StudioActivityEntry,
  StudioChangeEntry,
  StudioEnvVar,
  StudioGitStatus,
  StudioUndoSnapshot,
  VirtualProjectFile,
} from './buildAgent'

export type StudioTemplate = 'saas' | 'marketplace' | 'ecommerce' | 'ai-tool' | 'directory'

export type StudioMood =
  | 'premium'
  | 'playful'
  | 'enterprise'
  | 'minimal'
  | 'brutalist'
  | 'luxury'
  | 'consumer'
  | 'developer-tool'

export interface StudioTheme {
  mood: StudioMood
  primaryColor: string
  accentColor: string
  backgroundStyle: 'solid' | 'gradient' | 'grid' | 'glass'
  borderRadius: 'sm' | 'md' | 'lg' | 'xl'
  cardStyle: 'flat' | 'bordered' | 'glass' | 'shadow'
  buttonStyle: 'solid' | 'outline' | 'glow'
  typographyFeel: string
  layoutDensity: 'compact' | 'comfortable' | 'spacious'
}

export interface StudioBlock {
  id: string
  type: 'nav' | 'hero' | 'features' | 'pricing' | 'auth' | 'payments' | 'admin' | 'cta' | 'footer' | 'dashboard'
  title: string
  subtitle?: string
  items?: string[]
  cta?: string
}

export interface StudioVersion {
  id: string
  versionNumber: number
  versionLabel: string
  command: string
  summary: string
  friendlySummary: string
  blocks: StudioBlock[]
  theme?: StudioTheme
  modules?: string[]
  fileDiffs?: import('./buildAgent').FileDiff[]
  createdAt: string
}

export interface StudioState {
  template: StudioTemplate
  versions: StudioVersion[]
  activeVersionId: string
  versionCounter: number
  undoSnapshot?: StudioUndoSnapshot
  theme: StudioTheme
  modules: string[]
  envVars: StudioEnvVar[]
  externalSetup: ExternalSetupItem[]
  launchBlockers: LaunchBlocker[]
  changes: StudioChangeEntry[]
  activityLog: StudioActivityEntry[]
  gitStatus: StudioGitStatus
  files: VirtualProjectFile[]
  previewMode: 'desktop' | 'mobile'
  chatMessages: BuildAgentMessage[]
  previewErrors: string[]
}

export const DEFAULT_STUDIO_THEME: StudioTheme = {
  mood: 'minimal',
  primaryColor: '#6366f1',
  accentColor: '#3b82f6',
  backgroundStyle: 'solid',
  borderRadius: 'lg',
  cardStyle: 'bordered',
  buttonStyle: 'solid',
  typographyFeel: 'clean sans-serif',
  layoutDensity: 'comfortable',
}

export const STUDIO_TEMPLATES: { id: StudioTemplate; label: string }[] = [
  { id: 'saas', label: 'SaaS' },
  { id: 'marketplace', label: 'Marketplace' },
  { id: 'ecommerce', label: 'E-commerce' },
  { id: 'ai-tool', label: 'AI Tool' },
  { id: 'directory', label: 'Directory' },
]

export function createDefaultStudioExtras(): Pick<
  StudioState,
  | 'versionCounter'
  | 'undoSnapshot'
  | 'theme'
  | 'modules'
  | 'envVars'
  | 'externalSetup'
  | 'launchBlockers'
  | 'changes'
  | 'activityLog'
  | 'gitStatus'
  | 'files'
  | 'previewMode'
  | 'chatMessages'
  | 'previewErrors'
> {
  return {
    versionCounter: 1,
    undoSnapshot: undefined,
    theme: { ...DEFAULT_STUDIO_THEME },
    modules: [],
    envVars: [],
    externalSetup: [],
    launchBlockers: [],
    changes: [],
    activityLog: [],
    gitStatus: { synced: true, pendingChanges: 0, prStatus: 'none' },
    files: [],
    previewMode: 'desktop',
    chatMessages: [],
    previewErrors: [],
  }
}

export function normalizeStudioState(partial: Partial<StudioState> | undefined, _buildName: string): StudioState {
  const extras = createDefaultStudioExtras()
  if (!partial?.versions?.length) {
    return {
      template: partial?.template ?? 'saas',
      versions: [],
      activeVersionId: '',
      ...extras,
      ...partial,
      theme: { ...extras.theme, ...partial?.theme },
    }
  }
  return {
    template: partial.template ?? 'saas',
    versions: partial.versions,
    activeVersionId: partial.activeVersionId ?? partial.versions[0]?.id ?? '',
    versionCounter: partial.versionCounter ?? extras.versionCounter,
    undoSnapshot: partial.undoSnapshot,
    theme: { ...extras.theme, ...partial.theme },
    modules: partial.modules ?? extras.modules,
    envVars: partial.envVars ?? extras.envVars,
    externalSetup: partial.externalSetup ?? extras.externalSetup,
    launchBlockers: partial.launchBlockers ?? extras.launchBlockers,
    changes: partial.changes ?? extras.changes,
    activityLog: partial.activityLog ?? extras.activityLog,
    gitStatus: { ...extras.gitStatus, ...partial.gitStatus },
    files: partial.files ?? extras.files,
    previewMode: partial.previewMode ?? extras.previewMode,
    chatMessages: partial.chatMessages ?? extras.chatMessages,
    previewErrors: partial.previewErrors ?? extras.previewErrors,
  }
}
