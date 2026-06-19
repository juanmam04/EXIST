import type { VercelRequest, VercelResponse } from '@vercel/node'
import { getCloudSnapshotByVersionId } from '../../../../../server/buildFilesRepository.js'
import { isDbConfigured } from '../../../../../server/db.js'
import { handleApiError, methodNotAllowed } from '../../../../_lib.js'
import { readUserId } from '../../../../_userId.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    methodNotAllowed(res, 'GET')
    return
  }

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
  const versionId = req.query.versionId
  if (typeof buildId !== 'string' || !buildId.trim()) {
    res.status(400).json({ error: 'buildId required' })
    return
  }
  if (typeof versionId !== 'string' || !versionId.trim()) {
    res.status(400).json({ error: 'versionId required' })
    return
  }

  try {
    const snapshot = await getCloudSnapshotByVersionId(buildId, userId, versionId)
    if (!snapshot) {
      res.status(404).json({ error: 'Snapshot not found' })
      return
    }
    res.status(200).json(snapshot)
  } catch (error) {
    handleApiError(res, error, 'Studio file snapshot')
  }
}
