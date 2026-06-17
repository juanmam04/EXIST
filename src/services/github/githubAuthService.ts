import { STUDIO_CAPABILITIES } from '../../lib/studioConfig'
import type { GitHubConnection } from '../../types/github'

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

export function defaultGitHubConnection(): GitHubConnection {
  return {
    connected: false,
    accessTokenStatus: 'missing',
    scopes: [],
    reposAccess: 'none',
    selectedRepos: [],
    isMock: !STUDIO_CAPABILITIES.realGitHub,
  }
}

export async function connectGitHub(): Promise<GitHubConnection> {
  const real = await apiPost<GitHubConnection>('/connect', {})
  if (real) return { ...real, isMock: false }

  await delay(500)
  return {
    connected: true,
    githubUser: 'dev-user',
    accessTokenStatus: 'connected',
    scopes: ['repo', 'read:user'],
    installedAt: new Date().toISOString(),
    reposAccess: 'selected',
    selectedRepos: [],
    isMock: true,
  }
}

export async function disconnectGitHub(): Promise<GitHubConnection> {
  await apiPost('/disconnect', {})
  return defaultGitHubConnection()
}

export function getGitHubConnection(stored: GitHubConnection | undefined): GitHubConnection {
  return stored ?? defaultGitHubConnection()
}

export async function refreshGitHubToken(): Promise<GitHubConnection> {
  const real = await apiPost<GitHubConnection>('/refresh', {})
  if (real) return real
  await delay(300)
  return {
    ...defaultGitHubConnection(),
    connected: true,
    accessTokenStatus: 'connected',
    isMock: true,
  }
}
