import type {
  ConnectRepoInput,
  CreateRepoInput,
  GitHubCommitRef,
  GitHubRepoInspection,
  GitHubRepoRef,
  StudioRepoConnection,
} from '../../types/github'
import { STUDIO_CAPABILITIES } from '../../lib/studioConfig'
import { ghApi } from './githubApiClient'
import * as projectFiles from '../projectFiles/projectFileService'
import { commitMultipleFiles } from './githubContentService'

function delay(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

export async function listRepos(_query?: string): Promise<GitHubRepoRef[]> {
  try {
    const real = await ghApi<{ repos: GitHubRepoRef[] }>('/repos/list', {
      method: 'POST',
      body: JSON.stringify({ query: _query }),
    })
    if (real?.repos) return real.repos
    if (STUDIO_CAPABILITIES.realGitHub) {
      throw new Error('No repositories returned from GitHub')
    }
  } catch (error) {
    console.warn('[EXIST] listRepos failed:', error)
    if (STUDIO_CAPABILITIES.realGitHub) {
      throw error instanceof Error ? error : new Error('Failed to load repositories')
    }
  }

  await delay(400)
  return [
    {
      owner: 'dev-user',
      name: 'my-existing-app',
      fullName: 'dev-user/my-existing-app',
      url: 'https://github.com/dev-user/my-existing-app',
      visibility: 'private',
      defaultBranch: 'main',
      updatedAt: new Date().toISOString(),
    },
  ]
}

export async function getRepo(owner: string, name: string): Promise<GitHubRepoRef | null> {
  const repos = await listRepos()
  return repos.find((r) => r.owner === owner && r.name === name) ?? null
}

export async function createRepo(input: CreateRepoInput): Promise<GitHubRepoRef> {
  const real = await ghApi<GitHubRepoRef>('/repos', {
    method: 'POST',
    body: JSON.stringify(input),
  })
  if (real) return real

  await delay(700)
  return {
    owner: input.owner,
    name: input.name,
    fullName: `${input.owner}/${input.name}`,
    url: `https://github.com/${input.owner}/${input.name}`,
    visibility: input.visibility,
    defaultBranch: 'main',
    description: input.description,
    updatedAt: new Date().toISOString(),
  }
}

export async function inspectRepo(owner: string, name: string): Promise<GitHubRepoInspection> {
  const real = await ghApi<GitHubRepoInspection>('/repos/inspect', {
    method: 'POST',
    body: JSON.stringify({ owner, name }),
  })
  if (real) return real

  await delay(350)
  const empty = name.includes('empty')
  if (empty) {
    return {
      supportLevel: 'empty',
      hasPackageJson: false,
      hasEnvExample: false,
      hasReadme: false,
      detectedRoutes: [],
      recommendedAction: 'EXIST can initialize this repo.',
    }
  }
  return {
    framework: 'React + Vite',
    supportLevel: 'supported',
    hasPackageJson: true,
    hasEnvExample: true,
    hasReadme: true,
    detectedRoutes: ['home', 'login'],
    recommendedAction: 'EXIST can create a branch and apply changes safely.',
  }
}

export function connectRepoToBuild(repo: GitHubRepoRef, inspection?: GitHubRepoInspection): StudioRepoConnection {
  return {
    repo,
    currentBranch: repo.defaultBranch,
    openPullRequests: [],
    connectedAt: new Date().toISOString(),
    inspection,
  }
}

export async function connectExistingRepo(input: ConnectRepoInput): Promise<StudioRepoConnection> {
  const repos = await listRepos(`${input.owner}/${input.name}`)
  const repo = repos.find((r) => r.owner === input.owner && r.name === input.name)
  if (!repo) throw new Error('Repository not found')
  const inspection = await inspectRepo(input.owner, input.name)
  return connectRepoToBuild(repo, inspection)
}

export async function importRepoSourceFiles(
  owner: string,
  name: string,
  branch?: string,
): Promise<{ files: { path: string; content: string }[]; branch: string; imported: number; skipped: number }> {
  const real = await ghApi<{ files: { path: string; content: string }[]; branch: string; imported: number; skipped: number }>(
    '/repos/import-source',
    {
      method: 'POST',
      body: JSON.stringify({ owner, name, branch }),
    },
  )
  if (real) return real

  await delay(500)
  return { files: [], branch: branch ?? 'main', imported: 0, skipped: 0 }
}

export async function createAndConnectRepo(
  input: CreateRepoInput,
  buildName: string,
  buildId?: string,
): Promise<{ repo: StudioRepoConnection; initialCommit: GitHubCommitRef }> {
  const repoRef = await createRepo(input)
  const repo = connectRepoToBuild(repoRef, {
    supportLevel: 'empty',
    hasPackageJson: false,
    hasEnvExample: false,
    hasReadme: Boolean(input.initializeWithReadme),
    detectedRoutes: [],
    recommendedAction: 'Initialized by EXIST.',
  })

  if (buildId) {
    const files = projectFiles.listFiles(buildId).map((f) => ({ path: f.path, content: f.content }))
    if (files.length) {
      const committed = await commitMultipleFiles(
        repoRef.owner,
        repoRef.name,
        files,
        repoRef.defaultBranch,
        `Initialize ${buildName} with EXIST`,
      )
      if (!committed.mock) {
        return {
          repo,
          initialCommit: {
            sha: committed.sha,
            message: committed.message,
            branch: committed.branch,
            url: committed.url,
            mock: false,
          },
        }
      }
    }
  }

  const latest = await ghApi<{ commit: { sha: string; message: string; url: string } | null }>(
    '/repos/latest-commit',
    {
      method: 'POST',
      body: JSON.stringify({
        owner: repoRef.owner,
        repo: repoRef.name,
        branch: repoRef.defaultBranch,
      }),
    },
  )

  if (latest?.commit) {
    const initialCommit: GitHubCommitRef = {
      sha: latest.commit.sha,
      message: latest.commit.message,
      branch: repoRef.defaultBranch,
      url: latest.commit.url,
      mock: false,
    }
    return { repo, initialCommit }
  }

  await delay(500)
  const initialCommit: GitHubCommitRef = {
    sha: `mock_init_${Date.now().toString(36)}`,
    message: `Initialize ${buildName} with EXIST`,
    branch: repoRef.defaultBranch,
    url: `${repoRef.url}/commit/mock`,
    mock: true,
  }

  return { repo, initialCommit }
}
