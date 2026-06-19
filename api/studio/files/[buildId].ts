import type { VercelRequest, VercelResponse } from '@vercel/node'
import {
  deleteCloudBuildFile,
  listCloudBuildFiles,
  upsertCloudBuildFiles,
} from '../../../server/buildFilesRepository.js'
import { isDbConfigured } from '../../../server/db.js'
import { handleApiError, methodNotAllowed, readJsonBody } from '../../_lib.js'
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
      const files = await listCloudBuildFiles(buildId, userId)
      res.status(200).json({ files })
      return
    }

    if (req.method === 'PUT') {
      const body = readJsonBody<{ files?: { path: string; content: string; language?: string }[] }>(req)
      if (!Array.isArray(body.files)) {
        res.status(400).json({ error: 'files array required' })
        return
      }
      const count = await upsertCloudBuildFiles(buildId, userId, body.files)
      res.status(200).json({ ok: true, count })
      return
    }

    if (req.method === 'DELETE') {
      const body = readJsonBody<{ path?: string }>(req)
      const path = typeof body.path === 'string' ? body.path : ''
      if (!path) {
        res.status(400).json({ error: 'path required' })
        return
      }
      await deleteCloudBuildFile(buildId, userId, path)
      res.status(200).json({ ok: true })
      return
    }

    methodNotAllowed(res, 'GET, PUT, DELETE')
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Studio files request failed'
    if (message === 'Build not found') {
      res.status(404).json({ error: message })
      return
    }
    handleApiError(res, error, 'Studio files')
  }
}

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '4mb',
    },
  },
  maxDuration: 60,
}
