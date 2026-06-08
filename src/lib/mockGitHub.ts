import type { GitHubCommit, GitHubIssue, GitHubRepoState } from '../types/github'

export function mockGitHubState(repoName: string): GitHubRepoState {
  return {
    repoName,
    repoUrl: `https://github.com/exist-builds/${repoName}`,
    visibility: 'public',
    recentCommits: [
      { sha: 'a1b2c3d', message: 'feat: add onboarding empty state', date: '2026-06-05T10:00:00.000Z' },
      { sha: 'e4f5g6h', message: 'fix: scope guard on session 2', date: '2026-06-04T18:00:00.000Z' },
      { sha: 'i7j8k9l', message: 'chore: update README with build status', date: '2026-06-03T14:00:00.000Z' },
    ] as GitHubCommit[],
    openIssues: [
      { number: 12, title: 'Session 03: settings page', labels: ['build'] },
      { number: 11, title: 'Feedback: clarify core loop on landing', labels: ['feedback'] },
    ] as GitHubIssue[],
    closedIssues: [
      { number: 10, title: 'Session 02: auth flow', labels: ['build'] },
      { number: 9, title: 'V1 milestone setup', labels: ['milestone'] },
    ] as GitHubIssue[],
  }
}

export function suggestRepoName(buildName: string): string {
  return buildName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32) || 'my-build'
}
