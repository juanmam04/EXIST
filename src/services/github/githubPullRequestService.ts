import type { GitHubPullRequestRef } from '../../types/github'

function delay(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

export interface CreatePrInput {
  title: string
  body: string
  head: string
  base: string
  versionId?: string
}

export async function createPullRequest(
  _owner: string,
  _repo: string,
  data: CreatePrInput,
): Promise<GitHubPullRequestRef> {
  await delay(800)
  const num = Math.floor(Math.random() * 900) + 100
  return {
    number: num,
    title: data.title,
    url: `https://github.com/${_owner}/${_repo}/pull/${num}`,
    branch: data.head,
    state: 'open',
    createdAt: new Date().toISOString(),
    versionId: data.versionId,
    mock: true,
  }
}

export async function getPullRequest(
  _owner: string,
  _repo: string,
  _number: number,
): Promise<GitHubPullRequestRef | null> {
  await delay(200)
  return null
}
