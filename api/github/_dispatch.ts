import type { VercelRequest, VercelResponse } from '@vercel/node'
import { applyGitHubHandlerResult, handleGitHubRequest } from '../../server/github/handler.js'
import { readJsonBody } from '../_lib.js'
import { readUserId } from '../_userId.js'

export async function dispatchGitHub(
  req: VercelRequest,
  res: VercelResponse,
  path: string,
): Promise<void> {
  const body = req.method === 'GET' || req.method === 'HEAD' ? undefined : readJsonBody(req)
  const result = await handleGitHubRequest({
    method: req.method ?? 'GET',
    path,
    userId: readUserId(req),
    query: req.query as Record<string, string | string[] | undefined>,
    body,
  })
  applyGitHubHandlerResult(res, result)
}

export function handleGitHubApiError(res: VercelResponse, error: unknown): void {
  const status = (error as { status?: number }).status ?? 500
  const message = error instanceof Error ? error.message : 'GitHub request failed'
  res.status(status).json({ error: message })
}
