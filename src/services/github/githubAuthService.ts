import type { GitHubConnection } from '../../types/github'
import { STUDIO_CAPABILITIES } from '../../lib/studioConfig'
import { getApiBase } from '../../lib/appUrl'
import { ghApi, setGitHubUserIdProvider } from './githubApiClient'

export { setGitHubUserIdProvider }

const OAUTH_USER_KEY = 'exist-github-oauth-user'

function apiUrl(path: string): string {
  const base = getApiBase()
  return `${base}${path.startsWith('/') ? path : `/${path}`}`
}

function delay(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

export function markGitHubOAuthPending(userId: string): void {
  try {
    sessionStorage.setItem(OAUTH_USER_KEY, userId)
  } catch {
    /* private mode */
  }
}

export function consumeGitHubOAuthPendingUserId(): string | null {
  try {
    const value = sessionStorage.getItem(OAUTH_USER_KEY)
    if (value) sessionStorage.removeItem(OAUTH_USER_KEY)
    return value?.trim() || null
  } catch {
    return null
  }
}

export async function connectGitHub(userId: string, returnTo?: string): Promise<GitHubConnection | 'redirecting'> {
  if (STUDIO_CAPABILITIES.realGitHub) {
    markGitHubOAuthPending(userId)
    const res = await fetch(apiUrl('/api/github/oauth/url'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-User-Id': userId,
      },
      credentials: 'include',
      body: JSON.stringify({ returnTo: returnTo ?? window.location.href }),
    })
    if (!res.ok) {
      try {
        sessionStorage.removeItem(OAUTH_USER_KEY)
      } catch {
        /* ignore */
      }
      const ct = res.headers.get('content-type') ?? ''
      let data: { error?: string } = {}
      if (ct.includes('application/json')) {
        data = (await res.json().catch(() => ({}))) as { error?: string }
      } else {
        const text = await res.text().catch(() => '')
        try {
          data = JSON.parse(text) as { error?: string }
        } catch {
          /* not JSON */
        }
      }
      if (data.error) throw new Error(data.error)
      if (res.status === 404) {
        throw new Error('GitHub API route not found. Redeploy the app or run npm run dev locally.')
      }
      throw new Error(
        res.status === 401
          ? 'Sign in to EXIST before connecting GitHub.'
          : res.status === 503
            ? 'GitHub OAuth is not configured on the server.'
            : `GitHub OAuth failed (${res.status})`,
      )
    }
    const { url } = (await res.json()) as { url: string }
    window.location.href = url
    return 'redirecting'
  }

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

export async function fetchGitHubConnection(
  userId: string,
  options?: { strict?: boolean },
): Promise<GitHubConnection> {
  if (!STUDIO_CAPABILITIES.realGitHub) return defaultGitHubConnection()
  if (!userId?.trim()) {
    if (options?.strict) throw new Error('Missing user id for GitHub connection')
    return defaultGitHubConnection()
  }

  try {
    const res = await fetch(apiUrl('/api/github/connection'), {
      headers: { 'X-User-Id': userId },
      credentials: 'include',
    })
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      const message = data.error ?? `GitHub connection check failed (${res.status})`
      if (options?.strict) throw new Error(message)
      return defaultGitHubConnection()
    }
    const data = (await res.json()) as GitHubConnection
    return { ...data, isMock: false }
  } catch (e) {
    if (options?.strict) throw e instanceof Error ? e : new Error('GitHub connection check failed')
    return defaultGitHubConnection()
  }
}

export async function disconnectGitHub(options?: { wasMock?: boolean }): Promise<GitHubConnection> {
  const cleared = defaultGitHubConnection()

  if (options?.wasMock || !STUDIO_CAPABILITIES.realGitHub) {
    return cleared
  }

  try {
    const real = await ghApi<GitHubConnection>('/disconnect', { method: 'POST', body: '{}' })
    if (real) return { ...real, isMock: false }
  } catch {
    /* still clear local studio state */
  }

  return cleared
}

export function getGitHubConnection(stored: GitHubConnection | undefined): GitHubConnection {
  return normalizeGitHubConnection(stored)
}

export async function refreshGitHubToken(userId: string): Promise<GitHubConnection> {
  return fetchGitHubConnection(userId, { strict: false })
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

/** Drop stale preview/mock GitHub when real OAuth is enabled (e.g. dev-user from local dev). */
export function normalizeGitHubConnection(stored: GitHubConnection | undefined): GitHubConnection {
  const base = stored ?? defaultGitHubConnection()
  if (STUDIO_CAPABILITIES.realGitHub && base.isMock) {
    return defaultGitHubConnection()
  }
  return base
}
