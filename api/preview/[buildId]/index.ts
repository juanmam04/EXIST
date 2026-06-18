import type { VercelRequest, VercelResponse } from '@vercel/node'
import { getPreviewStatus } from '../../../server/preview/previewManager.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  const buildId = req.query.buildId
  if (typeof buildId !== 'string' || !buildId.trim()) {
    res.status(400).json({ error: 'buildId required' })
    return
  }

  const status = getPreviewStatus(buildId)
  if (!status) {
    res.status(404).json({ error: 'No active preview' })
    return
  }

  res.status(200).json(status)
}
