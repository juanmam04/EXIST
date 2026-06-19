import type { VercelRequest, VercelResponse } from '@vercel/node'
import { getPreviewLogs } from '../../../server/preview/previewManager.js'
import { methodNotAllowed } from '../../_lib.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    methodNotAllowed(res, 'GET')
    return
  }

  if (process.env.VERCEL === '1' && process.env.VERCEL_ENV === 'production') {
    res.status(200).json({ logs: [] })
    return
  }

  const buildId = req.query.buildId
  if (typeof buildId !== 'string' || !buildId.trim()) {
    res.status(400).json({ error: 'buildId required' })
    return
  }

  res.status(200).json({ logs: getPreviewLogs(buildId) })
}
