import { getApiBase } from '../../lib/appUrl'
import { STUDIO_CAPABILITIES } from '../../lib/studioConfig'

function apiUrl(path: string): string {
  const base = getApiBase()
  return `${base}${path.startsWith('/') ? path : `/${path}`}`
}

let userIdProvider: () => string | null = () => null

export function setGitHubUserIdProvider(provider: () => string | null): void {
  userIdProvider = provider
}

export function isRealGitHubEnabled(): boolean {
  return STUDIO_CAPABILITIES.realGitHub
}

export async function fetchGitHubStatus(): Promise<{ configured: boolean; persistentStorage?: boolean }> {
  try {
    const res = await fetch(apiUrl('/api/github/status'))
    if (!res.ok) return { configured: false }
    return (await res.json()) as { configured: boolean; persistentStorage?: boolean }
  } catch {
    return { configured: false }
  }
}

export async function ghApi<T>(path: string, init?: RequestInit): Promise<T | null> {
  if (!STUDIO_CAPABILITIES.realGitHub) return null
  const userId = userIdProvider()
  if (!userId) throw new Error('Sign in required for GitHub')

  const res = await fetch(apiUrl(`/api/github${path}`), {
    ...init,
    credentials: 'include',
    signal: AbortSignal.timeout(30_000),
    headers: {
      'Content-Type': 'application/json',
      'X-User-Id': userId,
      ...init?.headers,
    },
  })

  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error((data as { error?: string }).error ?? `GitHub request failed (${res.status})`)
  }

  return (await res.json()) as T
}
