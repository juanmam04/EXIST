import type { GitHubPullRequestRef } from '../../types/github'
import { ghApi } from './githubApiClient'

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
  owner: string,
  repo: string,
  data: CreatePrInput,
): Promise<GitHubPullRequestRef> {
  const real = await ghApi<{ number: number; title: string; url: string; branch: string }>('/pull-requests', {
    method: 'POST',
    body: JSON.stringify({
      owner,
      repo,
      title: data.title,
      body: data.body,
      head: data.head,
      base: data.base,
    }),
  })
  if (real) {
    return {
      number: real.number,
      title: real.title,
      url: real.url,
      branch: real.branch,
      state: 'open',
      createdAt: new Date().toISOString(),
      versionId: data.versionId,
      mock: false,
    }
  }

  await delay(800)
  const num = Math.floor(Math.random() * 900) + 100
  return {
    number: num,
    title: data.title,
    url: `https://github.com/${owner}/${repo}/pull/${num}`,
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
