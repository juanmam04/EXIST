export { setGitHubUserIdProvider } from './githubApiClient'

export {
  connectGitHub,
  disconnectGitHub,
  fetchGitHubConnection,
  consumeGitHubOAuthPendingUserId,
  markGitHubOAuthPending,
  getGitHubConnection,
  refreshGitHubToken,
  defaultGitHubConnection,
} from './githubAuthService'

export {
  listRepos,
  getRepo,
  createRepo,
  inspectRepo,
  connectRepoToBuild,
  connectExistingRepo,
  createAndConnectRepo,
  importRepoSourceFiles,
} from './githubRepoService'

export {
  getFile,
  createOrUpdateFile,
  getTree,
  commitMultipleFiles,
} from './githubContentService'

export { createBranch, getBranch } from './githubBranchService'

export { createPullRequest, getPullRequest } from './githubPullRequestService'

export {
  branchNameFromCommand,
  commitMessageFromCommand,
  prDescriptionFromVersion,
  markVersionSynced,
  syncVersionToBranch,
  createPrFromVersion,
  commitVersionToMain,
  getLatestGitHubActivity,
} from './githubSyncService'

export type { FileChange } from './githubContentService'
export type { CreatePrInput } from './githubPullRequestService'
export type { PrData, CommitData, GitActivity } from './githubSyncService'
