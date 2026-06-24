import type { VercelRequest, VercelResponse } from '@vercel/node'
import { isDbConfigured } from '../../../server/db.js'
import {
  deleteProgressUpdate,
  listProgressUpdates,
} from '../../../server/progressUpdatesRepository.js'
import { handleApiError, methodNotAllowed } from '../../_lib.js'
import { readUserId } from '../../_userId.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!isDbConfigured()) {
    res.status(503).json({ error: 'Database not configured' })
    return
  }

  const userId = readUserId(req)
  if (!userId) {
    res.status(401).json({ error: 'Missing X-User-Id header.' })
    return
  }

  const buildId = req.query.buildId
  if (typeof buildId !== 'string' || !buildId.trim()) {
    res.status(400).json({ error: 'buildId required' })
    return
  }

  try {
    if (req.method === 'GET') {
      const updates = await listProgressUpdates(buildId, userId)
      res.status(200).json({ updates })
      return
    }

    methodNotAllowed(res, 'GET')
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Progress request failed'
    if (message === 'Build not found') {
      res.status(404).json({ error: message })
      return
    }
    handleApiError(res, error, 'Progress')
  }
}
