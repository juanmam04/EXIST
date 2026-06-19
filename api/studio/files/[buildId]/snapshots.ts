import type { VercelRequest, VercelResponse } from '@vercel/node'
import { saveCloudFileSnapshot } from '../../../../server/buildFilesRepository.js'
import { isDbConfigured } from '../../../../server/db.js'
import { handleApiError, methodNotAllowed, readJsonBody } from '../../../_lib.js'
import { readUserId } from '../../../_userId.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    methodNotAllowed(res, 'POST')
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
  if (typeof buildId !== 'string' || !buildId.trim()) {
    res.status(400).json({ error: 'buildId required' })
    return
  }

  const body = readJsonBody<{
    versionId?: string
    reason?: string
    command?: string
    files?: { path: string; content: string }[]
  }>(req)

  if (!body.reason || !Array.isArray(body.files)) {
    res.status(400).json({ error: 'reason and files required' })
    return
  }

  try {
    const snapshot = await saveCloudFileSnapshot(buildId, userId, {
      versionId: typeof body.versionId === 'string' ? body.versionId : undefined,
      reason: body.reason,
      command: typeof body.command === 'string' ? body.command : '',
      files: body.files,
    })
    res.status(200).json(snapshot)
  } catch (error) {
    handleApiError(res, error, 'Studio file snapshot')
  }
}
