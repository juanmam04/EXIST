import type { VercelRequest, VercelResponse } from '@vercel/node'
import { dispatchGitHub, handleGitHubApiError } from './_dispatch.js'

function readSubPath(req: VercelRequest): string {
  const segments = req.query.path
  if (Array.isArray(segments) && segments.length > 0) return segments.join('/')
  if (typeof segments === 'string' && segments) return segments

  const pathname = (req.url ?? '').split('?')[0] ?? ''
  const prefix = '/api/github'
  if (pathname.startsWith(prefix)) {
    return pathname.slice(prefix.length).replace(/^\/+/, '')
  }

  // Vercel catch-all: req.url is often relative to the function (e.g. /repos/list)
  return pathname.replace(/^\/+/, '')
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const subPath = readSubPath(req)
  try {
    await dispatchGitHub(req, res, subPath)
  } catch (error) {
    handleGitHubApiError(res, error)
  }
}
