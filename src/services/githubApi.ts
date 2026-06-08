import type { CreateRepoOptions, GitHubRepoState } from '../types/github'
import { mockGitHubState } from '../lib/mockGitHub'

export async function createGitHubRepoMock(options: CreateRepoOptions): Promise<GitHubRepoState> {
  await new Promise((r) => setTimeout(r, 900))
  return mockGitHubState(options.repoName)
}

export async function fetchGitHubRepoMock(repoName: string): Promise<GitHubRepoState> {
  await new Promise((r) => setTimeout(r, 400))
  return mockGitHubState(repoName)
}

// Replace with GitHub OAuth + REST API when connected
