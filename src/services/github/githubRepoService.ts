import { STUDIO_CAPABILITIES } from '../../lib/studioConfig'
import type {
  ConnectRepoInput,
  CreateRepoInput,
  GitHubCommitRef,
  GitHubRepoInspection,
  GitHubRepoRef,
  StudioRepoConnection,
} from '../../types/github'

const API = '/api/github'

function delay(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

async function apiPost<T>(path: string, body: unknown): Promise<T | null> {
  if (!STUDIO_CAPABILITIES.realGitHub) return null
  try {
    const res = await fetch(`${API}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(body),
    })
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  }
}

export async function listRepos(_query?: string): Promise<GitHubRepoRef[]> {
  const real = await apiPost<{ repos: GitHubRepoRef[] }>('/repos/list', { query: _query })
  if (real?.repos) return real.repos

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
    {
      owner: 'dev-user',
      name: 'empty-starter',
      fullName: 'dev-user/empty-starter',
      url: 'https://github.com/dev-user/empty-starter',
      visibility: 'public',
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
  const real = await apiPost<GitHubRepoRef>('/repos', input)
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

export async function inspectRepo(_owner: string, name: string): Promise<GitHubRepoInspection> {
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
  const repo = await getRepo(input.owner, input.name)
  if (!repo) throw new Error('Repository not found')
  const inspection = await inspectRepo(input.owner, input.name)
  return connectRepoToBuild(repo, inspection)
}

export async function createAndConnectRepo(
  input: CreateRepoInput,
  buildName: string,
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
