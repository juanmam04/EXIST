import crypto from 'node:crypto'

const SECRET = process.env.GITHUB_OAUTH_STATE_SECRET ?? process.env.GITHUB_CLIENT_SECRET ?? 'exist-dev-state'

export interface OAuthStatePayload {
  userId: string
  returnTo: string
  ts: number
}

export function encodeOAuthState(payload: OAuthStatePayload): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
  const sig = crypto.createHmac('sha256', SECRET).update(body).digest('base64url')
  return `${body}.${sig}`
}

export function decodeOAuthState(state: string): OAuthStatePayload | null {
  const [body, sig] = state.split('.')
  if (!body || !sig) return null
  const expected = crypto.createHmac('sha256', SECRET).update(body).digest('base64url')
  if (sig !== expected) return null
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as OAuthStatePayload
    if (!payload.userId || !payload.returnTo) return null
    if (Date.now() - payload.ts > 15 * 60 * 1000) return null
    return payload
  } catch {
    return null
  }
}
