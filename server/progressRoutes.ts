import type { Express } from 'express'
import { requireUserId, type AuthedRequest } from './authMiddleware.js'
import { isDbConfigured } from './db.js'
import {
  ProgressInputError,
  generateAndSaveProgressUpdate,
} from './progressGenerate.js'
import {
  deleteProgressUpdate,
  listProgressUpdates,
} from './progressUpdatesRepository.js'

export function registerProgressRoutes(app: Express): void {
  app.get('/api/builds/:buildId/progress', requireUserId, async (req, res) => {
    if (!isDbConfigured()) {
      res.status(503).json({ error: 'Database not configured' })
      return
    }

    const userId = (req as AuthedRequest).userId
    const buildId = req.params.buildId

    try {
      const updates = await listProgressUpdates(buildId, userId)
      res.json({ updates })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load progress updates'
      res.status(message === 'Build not found' ? 404 : 500).json({ error: message })
    }
  })

  app.post('/api/builds/:buildId/progress/generate', requireUserId, async (req, res) => {
    if (!isDbConfigured()) {
      res.status(503).json({ error: 'Database not configured' })
      return
    }

    const userId = (req as AuthedRequest).userId
    const buildId = req.params.buildId

    try {
      const saved = await generateAndSaveProgressUpdate(buildId, userId, req.body)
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
  })

  app.delete(
    '/api/builds/:buildId/progress/:progressUpdateId',
    requireUserId,
    async (req, res) => {
      if (!isDbConfigured()) {
        res.status(503).json({ error: 'Database not configured' })
        return
      }

      const userId = (req as AuthedRequest).userId
      const { buildId, progressUpdateId } = req.params

      try {
        const deleted = await deleteProgressUpdate(buildId, userId, progressUpdateId)
        if (!deleted) {
          res.status(404).json({ error: 'Progress update not found' })
          return
        }
        res.json({ ok: true })
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Failed to delete progress update'
        res.status(message === 'Build not found' ? 404 : 500).json({ error: message })
      }
    },
  )
}
