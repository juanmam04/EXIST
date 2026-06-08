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
