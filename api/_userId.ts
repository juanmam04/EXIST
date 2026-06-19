import type { VercelRequest } from '@vercel/node'

export function readUserId(req: VercelRequest): string | null {
  const raw = req.headers['x-user-id']
  const value = Array.isArray(raw) ? raw[0] : raw
  return value?.trim() || null
}

export function requireUserId(req: VercelRequest): string | null {
  return readUserId(req)
}
