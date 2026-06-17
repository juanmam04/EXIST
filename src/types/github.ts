/** GitHub types — separate auth (sign-in) from repo access (building). */

export type GitHubAccessTokenStatus = 'connected' | 'missing' | 'expired' | 'error'

export type GitHubReposAccess = 'all' | 'selected' | 'none'

export type SourceControlStatus =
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

/** @deprecated Map legacy gitSync statuses */
export type LegacyGitSyncStatus =
  | 'no_repo'
  | 'repo_connected'
  | 'unsaved_changes'
  | 'version_saved'
  | 'pr_created'
  | 'committed'
  | 'deploy_pending'
  | 'deploy_ready'

export function migrateSourceControlStatus(
  status: SourceControlStatus | LegacyGitSyncStatus | string,
): SourceControlStatus {
  const map: Record<string, SourceControlStatus> = {
    no_repo: 'no_github_connected',
    repo_connected: 'repo_connected',
    unsaved_changes: 'unsynced_changes',
    version_saved: 'unsynced_changes',
    pr_created: 'pr_created',
    committed: 'committed_to_main',
    deploy_pending: 'deploy_preview_pending',
    deploy_ready: 'deploy_preview_ready',
  }
  if (status in map) return map[status]
  return status as SourceControlStatus
}

/** A) Sign-in with GitHub — identity only (Supabase OAuth). */
export interface GitHubSignInState {
  signedInWithGitHub: boolean
  githubUsername?: string
}

/**
 * B) Repository access — EXIST can create/edit repos, branches, commits, PRs.
 * Tokens live server-side when real integration is enabled.
 */
export interface GitHubConnection {
  connected: boolean
  githubUser?: string
  accessTokenStatus: GitHubAccessTokenStatus
  scopes: string[]
  installedAt?: string
  reposAccess: GitHubReposAccess
  selectedRepos: string[]
  /** True when using mock/dev adapter — never pretend otherwise */
  isMock: boolean
}

export interface GitHubRepoRef {
  owner: string
  name: string
  fullName: string
  url: string
  visibility: 'public' | 'private'
  defaultBranch: string
  description?: string
  updatedAt?: string
}

export interface GitHubRepoInspection {
  framework?: string
  supportLevel: 'supported' | 'partial' | 'unsupported' | 'empty'
  hasPackageJson: boolean
  hasEnvExample: boolean
  hasReadme: boolean
  detectedRoutes: string[]
  recommendedAction: string
}

export interface GitHubPullRequestRef {
  number: number
  title: string
  url: string
  branch: string
  state: 'draft' | 'open' | 'merged' | 'closed' | 'failed'
  createdAt: string
  versionId?: string
  mock?: boolean
}

export interface GitHubCommitRef {
  sha: string
  message: string
  branch: string
  url?: string
  mock?: boolean
}

export interface StudioRepoConnection {
  repo: GitHubRepoRef
  currentBranch: string
  latestCommit?: GitHubCommitRef
  openPullRequests: GitHubPullRequestRef[]
  connectedAt: string
  inspection?: GitHubRepoInspection
}

export type StudioBuildMode = 'unset' | 'preview_only' | 'real_build'

export interface CreateRepoInput {
  name: string
  owner: string
  visibility: 'public' | 'private'
  description?: string
  initializeWithReadme?: boolean
  addGitignore?: boolean
  addLicense?: boolean
}

export interface ConnectRepoInput {
  owner: string
  name: string
}

export type SaveToGitHubOption = 'pull_request' | 'commit_main' | 'exist_only' | 'discard'

export interface GitHubCommit {
  sha: string
  message: string
  date: string
}

export interface GitHubIssue {
  number: number
  title: string
  labels: string[]
}

export interface GitHubRepoState {
  repoName: string
  repoUrl: string
  visibility: 'public' | 'private'
  recentCommits: GitHubCommit[]
  openIssues: GitHubIssue[]
  closedIssues: GitHubIssue[]
}

export interface CreateRepoOptions {
  repoName: string
  visibility: 'public' | 'private'
  includeReadme: boolean
  includeV1Issues: boolean
  includeLabels: boolean
  includeMilestone: boolean
}
