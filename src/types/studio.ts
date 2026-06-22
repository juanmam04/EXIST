import type { GitHubConnection, StudioBuildMode, StudioRepoConnection } from './github'

export type StudioTemplate =
  | 'saas'
  | 'marketplace'
  | 'ecommerce'
  | 'ai-tool'
  | 'directory'
  | 'booking'
  | 'landing'
  | 'community'
  | 'job-board'
  | 'dashboard'

export type StudioStatus = 'ready' | 'thinking' | 'applying' | 'running' | 'error'

export type StudioConstructionPhase = 'interpret' | 'plan' | 'write' | 'preview' | 'version'

export interface StudioConstructionState {
  active: boolean
  phase: StudioConstructionPhase
  fileCount?: number
  versionNumber?: number
}

export type ChangeArea = 'UI' | 'Data' | 'Auth' | 'Payments' | 'Admin' | 'Environment' | 'Launch' | 'External'

export type ChangeStatus = 'applied' | 'needs_setup' | 'external_required' | 'planned'

export type StudioDrawerTab =
  | 'changes'
  | 'files'
  | 'versions'
  | 'external'
  | 'environment'
  | 'logs'
  | 'launch'
  | 'source'

export interface StudioTheme {
  style: 'default' | 'premium' | 'minimal' | 'bold' | 'glass'
  mode: 'dark' | 'light'
  accentColor: string
  backgroundColor?: string
  interactiveBackground?: boolean
}

export interface StudioPage {
  id: string
  type:
    | 'landing'
    | 'login'
    | 'dashboard'
    | 'admin'
    | 'pricing'
    | 'products'
    | 'listings'
    | 'checkout'
    | 'orders'
    | 'settings'
    | 'waitlist'
    | 'booking'
    | 'custom'
  title: string
  sections: string[]
  modules?: string[]
  /** Rich preview layout — synced from project files when design is upgraded */
  layout?: 'default' | 'professional' | 'premium_login'
  sectionDetails?: { title: string; body: string }[]
  audienceBlocks?: { title: string; body: string }[]
  benefits?: string[]
  secondaryCta?: string
}

export interface StudioModules {
  auth: { enabled: boolean; provider?: 'email' | 'google' | 'both' }
  payments: { enabled: boolean; provider?: 'stripe' | 'mercadopago' | null }
  admin: { enabled: boolean }
  reviews: { enabled: boolean }
  search: { enabled: boolean }
  cart: { enabled: boolean }
  inventory: { enabled: boolean }
  database: { enabled: boolean }
  deploy: { enabled: boolean }
  github: { enabled: boolean }
  analytics: { enabled: boolean }
  email: { enabled: boolean }
}

export interface AppCopy {
  locale: 'es' | 'en'
  market?: string
  currency?: string
  headline: string
  subheadline: string
  primaryCta: string
  stackNote?: string
}

export interface GeneratedApp {
  productType: StudioTemplate
  theme: StudioTheme
  pages: StudioPage[]
  modules: StudioModules
  dataModel: string[]
  errors: string[]
  copy: AppCopy
}

export interface StudioChange {
  id: string
  label: string
  area: ChangeArea
  status: ChangeStatus
  relatedPage?: string
  relatedModule?: string
  versionId?: string
  createdAt?: string
  filePath?: string
}

export interface StudioVersion {
  id: string
  number: number
  title: string
  command: string
  summary: string
  blocks: StudioBlock[]
  appState: GeneratedApp
  changes: StudioChange[]
  launchReadinessScore: number
  externalBlockers: string[]
  createdAt: string
  gitBranch?: string
  commitHash?: string
  prUrl?: string
  deploymentUrl?: string
  syncedToGitHub: boolean
  /** Source control state for this version */
  githubStatus?: GitSyncStatus
  repoUrl?: string
  deployed?: boolean
  fileSnapshotId?: string
  changedFiles?: string[]
  intent?: StudioIntent
}

/** @deprecated Use appState pages — kept for backward compat */
export interface StudioBlock {
  id: string
  type: 'nav' | 'hero' | 'features' | 'pricing' | 'auth' | 'payments' | 'admin' | 'cta' | 'footer' | 'listings' | 'products' | 'checkout' | 'reviews' | 'dashboard'
  title: string
  subtitle?: string
  items?: string[]
  cta?: string
  accentColor?: string
}

export type AgentMessageType =
  | 'user_message'
  | 'assistant_understanding'
  | 'assistant_plan'
  | 'assistant_working'
  | 'assistant_result'
  | 'assistant_clarification'
  | 'assistant_error'

export interface AgentWorkingStep {
  id: string
  label: string
  description: string
  status: 'waiting' | 'running' | 'done' | 'failed'
}

export interface StudioChatSuggestion {
  id: string
  label: string
  command: string
}

export type StudioImageMediaType = 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp'

/** Image attached to a studio chat message (stored as data URL for replay). */
export interface StudioChatImage {
  id?: string
  name: string
  mediaType: StudioImageMediaType
  dataUrl: string
}

export interface StudioMessage {
  id: string
  role: 'user' | 'exist'
  content: string
  attachments?: StudioChatImage[]
  proposal?: StudioProposal
  outcome?: StudioChatOutcome
  suggestions?: StudioChatSuggestion[]
  createdAt: string
  messageType?: AgentMessageType
  workingSteps?: AgentWorkingStep[]
  nextActions?: StudioChatSuggestion[]
  /** Cursor-style turn state */
  status?: 'running' | 'completed' | 'cancelled' | 'rolled_back'
  /** Version created when this turn was applied */
  versionId?: string
  /** Version to restore on rollback */
  rollbackVersionId?: string
  linkedUserMessageId?: string
  command?: string
  /** Progressive disclosure: simple summary + optional technical details */
  result?: StudioMessageResult
}

/** Simple user-facing outcome — technical detail lives in advancedDetails */
export interface StudioMessageResult {
  summary: string
  changeBullets: string[]
  versionLine?: string
  statusLine?: string
  nextHint?: string
  advancedDetails?: string[]
  transaction?: BuildTransactionSummary
}

export type StudioChatOutcome =
  | 'applied'
  | 'proposed'
  | 'clarification'
  | 'data_detected'
  | 'unsupported'
  | 'info'
  | 'failed_to_apply'

export interface BuildTransactionSummary {
  status: 'applied' | 'no_op' | 'failed'
  filesChanged: number
  previewChanged: boolean
  versionCreated: boolean
  gitStatus?: string
  reasonIfNoEffect?: string
  suggestedCommands?: StudioChatSuggestion[]
  nextActions?: StudioChatSuggestion[]
}

export type StudioIntent =
  | 'generate_mvp'
  | 'generate_phase_two'
  | 'change_primary_button_color'
  | 'change_accent_color'
  | 'change_background_color'
  | 'improve_screen_design'
  | 'improve_design'
  | 'change_design_variant'
  | 'improve_current_page_professionally'
  | 'add_interactive_background'
  | 'add_auth'
  | 'add_dashboard'
  | 'add_admin'
  | 'add_payments'
  | 'add_mercado_pago'
  | 'add_stripe'
  | 'add_database'
  | 'add_provider_profiles'
  | 'add_listings'
  | 'add_search'
  | 'add_reviews'
  | 'add_favorites'
  | 'add_booking'
  | 'add_product_catalog'
  | 'add_cart'
  | 'add_checkout'
  | 'add_orders'
  | 'add_inventory'
  | 'add_pricing'
  | 'fix_error'
  | 'blocking_launch'
  | 'prepare_launch'
  | 'seed_waitlist_email'
  | 'seed_test_user_email'
  | 'set_admin_email'
  | 'summarize_changes'
  | 'unknown'

export interface StudioProposal {
  understanding: string
  proposedChanges: string[]
  impact: Partial<Record<ChangeArea, string[]>>
  changes: StudioChange[]
  requiresConfirmation: boolean
  canAutoApply: boolean
  command: string
  intent: StudioIntent
  language: 'es' | 'en'
  readOnly?: boolean
  accentColor?: string
  backgroundColor?: string
  screen?: string
  contactEmail?: string
  enginePlanId?: string
  /** Human labels for agent plan card (current page, theme, etc.) */
  agentAffectedAreas?: string[]
}

export interface ExternalSetupItem {
  id: string
  name: string
  whyNeeded: string
  status: 'missing' | 'in_progress' | 'done'
  canExistDoIt: 'yes' | 'partially' | 'no'
  instructions: string
  provider?: string
}

export interface StudioEnvVar {
  id: string
  name: string
  provider: 'supabase' | 'stripe' | 'mercadopago' | 'resend' | 'github' | 'vercel' | 'analytics'
  required: boolean
  status: 'missing' | 'added' | 'invalid' | 'connected'
  value?: string
  explanation: string
  whereToGet: string
}

export interface LaunchReadinessItem {
  id: string
  label: string
  done: boolean
  blocker?: string
  category: 'ui' | 'auth' | 'data' | 'payments' | 'env' | 'admin' | 'deploy' | 'public' | 'legal' | 'analytics'
}

export interface StudioActivity {
  id: string
  timestamp: string
  userPrompt: string
  proposedChanges: string[]
  appliedChanges: string[]
  versionId?: string
  externalRequirementsAdded: string[]
  status: 'proposed' | 'applied' | 'cancelled' | 'restored' | 'git_synced'
}

export type BuildActivityStepStatus = 'waiting' | 'running' | 'done' | 'warning' | 'failed'

export interface BuildActivityStep {
  id: string
  label: string
  description: string
  status: BuildActivityStepStatus
  advancedDetails?: string
  timestamp?: string
}

export type BuildActivityStatus = 'running' | 'done' | 'warning' | 'failed' | 'cancelled'

export interface BuildActivity {
  id: string
  commandId: string
  userPrompt: string
  title: string
  status: BuildActivityStatus
  steps: BuildActivityStep[]
  createdAt: string
  completedAt?: string
  relatedVersionId?: string
  relatedChanges?: StudioChange[]
  advancedDetails?: string[]
}

export type GitSyncStatus =
  | 'no_github_connected'
  | 'github_connected_no_repo'
  | 'repo_connected'
  | 'preview_only_changes'
  | 'unsynced_changes'
  | 'branch_created'
  | 'pr_created'
  | 'committed_to_main'
  | 'deploy_preview_pending'
  | 'deploy_preview_ready'
  | 'production_live'
  | 'sync_error'
  /** @deprecated legacy values — migrated in buildStudioService */
  | 'no_repo'
  | 'unsaved_changes'
  | 'version_saved'
  | 'committed'
  | 'deploy_pending'
  | 'deploy_ready'

export interface StudioChatThread {
  id: string
  title: string
  messages: StudioMessage[]
  pendingProposal?: StudioProposal
  createdAt: string
  updatedAt: string
  /** Title updates from first user message while true */
  autoTitle?: boolean
}

export interface StudioGitSync {
  status: GitSyncStatus
  repoName?: string
  repoUrl?: string
  repoOwner?: string
  visibility?: 'public' | 'private'
  currentBranch?: string
  latestCommit?: string
  latestCommitSha?: string
  openPrs: { title: string; url: string; branch: string; number?: number; state?: string }[]
  unsyncedVersionIds: string[]
  deployPreviewUrl?: string
  deployStatus?: 'queued' | 'building' | 'ready' | 'failed'
  isMock: boolean
}

export interface StudioPreviewError {
  message: string
  stack?: string
  failingUrl?: string
  failingFile?: string
  capturedAt: string
}

export type StudioPreviewStatus = 'idle' | 'loading' | 'ok' | 'error'

export interface StudioPreviewContext {
  status: StudioPreviewStatus
  error?: StudioPreviewError
  lastCommand?: string
  lastVersionId?: string
  recentChangedFiles?: string[]
}

export interface StudioConversationMemory {
  lastIntent?: StudioIntent
  lastTargetPage?: string
  lastChangedFiles?: string[]
  lastChangedAreas?: ChangeArea[]
  lastVersionId?: string
  pendingPlan?: boolean
  lastPreviewError?: StudioPreviewError
  userStylePreferences?: string[]
  rejectedChanges?: string[]
}

/** Persisted product brief — created once at build/studio init */
export interface StudioProductBrief {
  productName: string
  productCategory: string
  targetUsers: string[]
  coreProblem: string
  productPromise: string
  primaryUserFlow: string
  secondaryUserFlow: string
  mvpScreens: string[]
  phaseTwoScreens: string[]
  notInV1: string[]
  requiredModules: string[]
  recommendedModules: string[]
  designDirection: string
  copyDirection: string
  market: string
  language: 'es' | 'en'
  currency?: string
}

export interface StudioState {
  template: StudioTemplate
  appState: GeneratedApp
  versions: StudioVersion[]
  activeVersionId: string
  messages: StudioMessage[]
  pendingProposal?: StudioProposal
  chatThreads: StudioChatThread[]
  activeChatId: string
  status: StudioStatus
  activityLog: StudioActivity[]
  buildActivities: BuildActivity[]
  activeBuildActivityId?: string
  externalSetup: ExternalSetupItem[]
  envVars: StudioEnvVar[]
  launchReadiness: LaunchReadinessItem[]
  gitSync: StudioGitSync
  /** preview_only = changes stay in EXIST; real_build = requires GitHub repo */
  buildMode: StudioBuildMode
  githubConnection: GitHubConnection
  repoConnection?: StudioRepoConnection
  previewRoute: string
  deviceMode: 'desktop' | 'mobile'
  drawerTab: StudioDrawerTab
  lastChanges: StudioChange[]
  productBrief?: StudioProductBrief
  previewContext?: StudioPreviewContext
  conversationMemory?: StudioConversationMemory
}

export const STUDIO_TEMPLATES: { id: StudioTemplate; label: string }[] = [
  { id: 'saas', label: 'SaaS' },
  { id: 'marketplace', label: 'Marketplace' },
  { id: 'ecommerce', label: 'E-commerce' },
  { id: 'ai-tool', label: 'AI Tool' },
  { id: 'directory', label: 'Directory' },
]

export const QUICK_COMMAND_GROUPS = {
  core: [
    'Generate MVP',
    'Generate Phase 2',
    'Improve design',
    'Fix current error',
    "What's blocking launch?",
  ],
  product: [
    'Add landing page',
    'Add auth',
    'Add dashboard',
    'Add admin panel',
    'Add pricing page',
  ],
  marketplace: [
    'Add listings',
    'Add provider profiles',
    'Add search',
    'Add reviews',
    'Add booking/contact',
  ],
  ecommerce: [
    'Add product catalog',
    'Add cart',
    'Add checkout',
    'Add orders',
    'Add inventory',
  ],
  infrastructure: [
    'Add database',
    'Add environment variables',
    'Add payments',
    'Connect GitHub',
    'Prepare deploy',
  ],
  launch: [
    'Prepare launch',
    'Generate public update',
    'Generate feedback questions',
  ],
} as const
