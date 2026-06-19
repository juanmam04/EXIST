import type { VercelRequest, VercelResponse } from '@vercel/node'
import { dispatchGitHub, handleGitHubApiError } from './_dispatch.js'
import { methodNotAllowed } from '../_lib.js'

/** GET /api/github/status */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    methodNotAllowed(res, 'GET')
    return
  }
  try {
    await dispatchGitHub(req, res, 'status')
  } catch (error) {
    handleGitHubApiError(res, error)
  }
}
