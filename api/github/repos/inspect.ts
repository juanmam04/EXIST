import type { VercelRequest, VercelResponse } from '@vercel/node'
import { dispatchGitHub, handleGitHubApiError } from '../_dispatch.js'
import { methodNotAllowed } from '../../_lib.js'

/** POST /api/github/repos/inspect */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    methodNotAllowed(res, 'POST')
    return
  }
  try {
    await dispatchGitHub(req, res, 'repos/inspect')
  } catch (error) {
    handleGitHubApiError(res, error)
  }
}
