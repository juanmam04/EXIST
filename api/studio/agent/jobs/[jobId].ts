import type { VercelRequest, VercelResponse } from '@vercel/node'
import { methodNotAllowed } from '../../../_lib.js'

/** Deprecated — jobs are stateless; client must POST /api/studio/agent/jobs with `resume`. */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    methodNotAllowed(res, 'GET')
    return
  }
  res.status(410).json({
    error: 'Use POST /api/studio/agent/jobs with the resume blob from the previous response.',
  })
}
