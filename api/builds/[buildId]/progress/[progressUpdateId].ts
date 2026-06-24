import type { VercelRequest, VercelResponse } from '@vercel/node'
import { isDbConfigured } from '../../../../server/db.js'
import { deleteProgressUpdate } from '../../../../server/progressUpdatesRepository.js'
import { handleApiError, methodNotAllowed } from '../../../_lib.js'
import { readUserId } from '../../../_userId.js'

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
  const progressUpdateId = req.query.progressUpdateId

  if (typeof buildId !== 'string' || !buildId.trim()) {
    res.status(400).json({ error: 'buildId required' })
    return
  }
  if (typeof progressUpdateId !== 'string' || !progressUpdateId.trim()) {
    res.status(400).json({ error: 'progressUpdateId required' })
    return
  }

  if (req.method !== 'DELETE') {
    methodNotAllowed(res, 'DELETE')
    return
  }

  try {
    const deleted = await deleteProgressUpdate(buildId, userId, progressUpdateId)
    if (!deleted) {
      res.status(404).json({ error: 'Progress update not found' })
      return
    }
    res.status(200).json({ ok: true })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to delete progress update'
    if (message === 'Build not found') {
      res.status(404).json({ error: message })
      return
    }
    handleApiError(res, error, 'Progress delete')
  }
}
