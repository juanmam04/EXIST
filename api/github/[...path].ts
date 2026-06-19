import type { VercelRequest, VercelResponse } from '@vercel/node'
import { applyGitHubHandlerResult, handleGitHubRequest } from '../../server/github/handler.js'
import { readJsonBody } from '../_lib.js'

function readUserId(req: VercelRequest): string | null {
  const raw = req.headers['x-user-id']
  const value = Array.isArray(raw) ? raw[0] : raw
  return value?.trim() || null
}

function readSubPath(req: VercelRequest): string {
  const segments = req.query.path
  if (Array.isArray(segments) && segments.length > 0) return segments.join('/')
  if (typeof segments === 'string' && segments) return segments

  const pathname = (req.url ?? '').split('?')[0] ?? ''
  const prefix = '/api/github'
  if (pathname.startsWith(prefix)) {
    return pathname.slice(prefix.length).replace(/^\/+/, '')
  }
  return ''
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const subPath = readSubPath(req)
  const body = req.method === 'GET' || req.method === 'HEAD' ? undefined : readJsonBody(req)

  try {
    const result = await handleGitHubRequest({
      method: req.method ?? 'GET',
      path: subPath,
      userId: readUserId(req),
      query: req.query as Record<string, string | string[] | undefined>,
      body,
    })
    applyGitHubHandlerResult(res, result)
  } catch (error) {
    const status = (error as { status?: number }).status ?? 500
    const message = error instanceof Error ? error.message : 'GitHub request failed'
    res.status(status).json({ error: message })
  }
}
