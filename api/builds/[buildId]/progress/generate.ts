import type { VercelRequest, VercelResponse } from '@vercel/node'
import { isDbConfigured } from '../../../../server/db.js'
import {
  ProgressInputError,
  generateAndSaveProgressUpdate,
} from '../../../../server/progressGenerate.js'
import { handleApiError, methodNotAllowed, readJsonBody } from '../../../_lib.js'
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
  if (typeof buildId !== 'string' || !buildId.trim()) {
    res.status(400).json({ error: 'buildId required' })
    return
  }

  if (req.method !== 'POST') {
    methodNotAllowed(res, 'POST')
    return
  }

  try {
    const body = readJsonBody(req)
    const saved = await generateAndSaveProgressUpdate(buildId, userId, body)
    res.status(201).json(saved)
  } catch (error) {
    if (error instanceof ProgressInputError) {
      res.status(400).json({ error: error.message })
      return
    }
    const message = error instanceof Error ? error.message : 'Generation failed'
    if (message === 'Build not found') {
      res.status(404).json({ error: message })
      return
    }
    console.error('[EXIST] Progress generate:', message)
    res.status(500).json({ error: 'Generation failed. Your input is safe. Try again.' })
  }
}

export const config = {
  maxDuration: 60,
}
