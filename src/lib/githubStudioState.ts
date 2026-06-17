import type { GitHubConnection, GitHubRepoRef, StudioBuildMode, StudioRepoConnection } from '../types/github'
import type { StudioGitSync, StudioState, StudioVersion } from '../types/studio'

export function isRepoConnected(studio: StudioState): boolean {
  return Boolean(studio.repoConnection?.repo) && studio.gitSync.status !== 'no_github_connected'
}

export function isPreviewOnly(studio: StudioState): boolean {
  return studio.buildMode === 'preview_only'
}

export function isRealBuild(studio: StudioState): boolean {
  return studio.buildMode === 'real_build' && isRepoConnected(studio)
}

export function studioAfterGitHubConnect(connection: GitHubConnection): Partial<StudioState> {
  return {
    githubConnection: connection,
    gitSync: {
      status: 'github_connected_no_repo',
      openPrs: [],
      unsyncedVersionIds: [],
      isMock: connection.isMock,
    },
    buildMode: 'unset',
    drawerTab: 'source',
  }
}

export function studioAfterGitHubDisconnect(connection: GitHubConnection): Partial<StudioState> {
  return {
    githubConnection: connection,
    buildMode: 'unset',
    repoConnection: undefined,
    gitSync: {
      status: 'no_github_connected',
      openPrs: [],
      unsyncedVersionIds: [],
      isMock: connection.isMock,
    },
    drawerTab: 'source',
  }
}

export function studioAfterPreviewOnly(): Partial<StudioState> {
  return {
    buildMode: 'preview_only',
    gitSync: {
      status: 'preview_only_changes',
      openPrs: [],
      unsyncedVersionIds: [],
      isMock: true,
    },
  }
}

export function studioAfterRepoConnect(
  repo: StudioRepoConnection,
  connection: GitHubConnection,
  initialCommitMessage?: string,
): Partial<StudioState> {
  const r = repo.repo
  return {
    buildMode: 'real_build',
    repoConnection: repo,
    githubConnection: connection,
    gitSync: {
      status: 'repo_connected',
      repoName: r.name,
      repoOwner: r.owner,
      repoUrl: r.url,
      visibility: r.visibility,
      currentBranch: repo.currentBranch,
      latestCommit: initialCommitMessage,
      latestCommitSha: repo.latestCommit?.sha,
      openPrs: repo.openPullRequests.map((pr) => ({
        title: pr.title,
        url: pr.url,
        branch: pr.branch,
        number: pr.number,
        state: pr.state,
      })),
      unsyncedVersionIds: [],
      isMock: connection.isMock,
    },
    drawerTab: 'source',
  }
}

export function versionAfterPr(
  version: StudioVersion,
  pr: { url: string; branch: string; number?: number },
  repoUrl: string,
): StudioVersion {
  return {
    ...version,
    gitBranch: pr.branch,
    prUrl: pr.url,
    repoUrl,
    syncedToGitHub: true,
    githubStatus: 'pr_created',
  }
}

export function versionAfterCommit(
  version: StudioVersion,
  commit: { sha: string; branch: string },
  repoUrl: string,
): StudioVersion {
  return {
    ...version,
    gitBranch: commit.branch,
    commitHash: commit.sha,
    repoUrl,
    syncedToGitHub: true,
    githubStatus: 'committed_to_main',
  }
}

export function versionPreviewOnly(version: StudioVersion): StudioVersion {
  return {
    ...version,
    syncedToGitHub: false,
    githubStatus: 'preview_only_changes',
  }
}

export function gitSyncAfterApply(
  gitSync: StudioGitSync,
  versionId: string,
  buildMode: StudioBuildMode,
): StudioGitSync {
  const status =
    buildMode === 'preview_only' ? 'preview_only_changes' : buildMode === 'real_build' ? 'unsynced_changes' : 'preview_only_changes'
  return {
    ...gitSync,
    status,
    unsyncedVersionIds: [...gitSync.unsyncedVersionIds, versionId],
  }
}

export function gitSyncLabelKey(status: GitSyncStatus): string {
  return `studio.github.status.${status}`
}

type GitSyncStatus = StudioGitSync['status']

export function filterRepos(repos: GitHubRepoRef[], query: string): GitHubRepoRef[] {
  const q = query.trim().toLowerCase()
  if (!q) return repos
  return repos.filter((r) => r.fullName.toLowerCase().includes(q) || r.name.toLowerCase().includes(q))
}
