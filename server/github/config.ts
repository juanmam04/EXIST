const rootUrl =
  process.env.GITHUB_OAUTH_RETURN_URL?.replace(/\/$/, '') ??
  process.env.CLIENT_URL?.split(',')[0]?.trim().replace(/\/$/, '') ??
  process.env.VITE_APP_URL?.replace(/\/$/, '') ??
  'https://exist-theta.vercel.app'

function devApiOrigin(): string {
  const port = process.env.PORT?.trim() || '3001'
  return `http://localhost:${port}`
}

const defaultCallback =
  process.env.NODE_ENV !== 'production'
    ? `${devApiOrigin()}/api/github/oauth/callback`
    : `${rootUrl}/api/github/oauth/callback`

export function isGitHubConfigured(): boolean {
  return Boolean(process.env.GITHUB_CLIENT_ID?.trim() && process.env.GITHUB_CLIENT_SECRET?.trim())
}

export function githubClientId(): string {
  const id = process.env.GITHUB_CLIENT_ID?.trim()
  if (!id) throw new Error('GITHUB_CLIENT_ID is not set')
  return id
}

export function githubClientSecret(): string {
  const secret = process.env.GITHUB_CLIENT_SECRET?.trim()
  if (!secret) throw new Error('GITHUB_CLIENT_SECRET is not set')
  return secret
}

export function githubCallbackUrl(): string {
  return (process.env.GITHUB_CALLBACK_URL ?? defaultCallback).replace(/\/$/, '')
}

export function githubOAuthScopes(): string {
  return process.env.GITHUB_OAUTH_SCOPES?.trim() || 'repo read:user'
}

export function githubDefaultReturnUrl(): string {
  return process.env.GITHUB_OAUTH_RETURN_URL?.trim() || rootUrl
}
