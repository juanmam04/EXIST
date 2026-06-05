import type { VercelRequest, VercelResponse } from '@vercel/node'

export function readJsonBody<T = Record<string, unknown>>(req: VercelRequest): T {
  if (req.body && typeof req.body === 'object') return req.body as T
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body) as T
    } catch {
      return {} as T
    }
  }
  return {} as T
}

export function methodNotAllowed(res: VercelResponse, allowed: string) {
  res.setHeader('Allow', allowed)
  res.status(405).json({ error: 'Method not allowed' })
}

export function handleApiError(res: VercelResponse, error: unknown, label: string) {
  const message = error instanceof Error ? error.message : `${label} failed`
  console.error(`[EXIST] ${label}:`, message)
  res.status(500).json({ error: message })
}
