import type { Express } from 'express'
import { requireUserId, type AuthedRequest } from './authMiddleware.js'
import {
  deleteCloudBuildFile,
  getCloudSnapshotByVersionId,
  listCloudBuildFiles,
  saveCloudFileSnapshot,
  upsertCloudBuildFiles,
} from './buildFilesRepository.js'
import { isDbConfigured } from './db.js'

export function registerStudioFilesRoutes(app: Express): void {
  app.get('/api/studio/files/:buildId', requireUserId, async (req, res) => {
    if (!isDbConfigured()) {
      res.status(503).json({ error: 'Database not configured' })
      return
    }
    const userId = (req as AuthedRequest).userId
    const buildId = req.params.buildId
    try {
      const files = await listCloudBuildFiles(buildId, userId)
      res.json({ files })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load files'
      res.status(message === 'Build not found' ? 404 : 500).json({ error: message })
    }
  })

  app.put('/api/studio/files/:buildId', requireUserId, async (req, res) => {
    if (!isDbConfigured()) {
      res.status(503).json({ error: 'Database not configured' })
      return
    }
    const userId = (req as AuthedRequest).userId
    const buildId = req.params.buildId
    const files = req.body?.files as { path: string; content: string; language?: string }[] | undefined
    if (!Array.isArray(files)) {
      res.status(400).json({ error: 'files array required' })
      return
    }
    try {
      const count = await upsertCloudBuildFiles(buildId, userId, files)
      res.json({ ok: true, count })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to save files'
      res.status(message === 'Build not found' ? 404 : 500).json({ error: message })
    }
  })

  app.delete('/api/studio/files/:buildId', requireUserId, async (req, res) => {
    if (!isDbConfigured()) {
      res.status(503).json({ error: 'Database not configured' })
      return
    }
    const userId = (req as AuthedRequest).userId
    const buildId = req.params.buildId
    const path = typeof req.body?.path === 'string' ? req.body.path : ''
    if (!path) {
      res.status(400).json({ error: 'path required' })
      return
    }
    try {
      await deleteCloudBuildFile(buildId, userId, path)
      res.json({ ok: true })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete file'
      res.status(500).json({ error: message })
    }
  })

  app.post('/api/studio/files/:buildId/snapshots', requireUserId, async (req, res) => {
    if (!isDbConfigured()) {
      res.status(503).json({ error: 'Database not configured' })
      return
    }
    const userId = (req as AuthedRequest).userId
    const buildId = req.params.buildId
    const { versionId, reason, command, files } = req.body ?? {}
    if (!reason || !Array.isArray(files)) {
      res.status(400).json({ error: 'reason and files required' })
      return
    }
    try {
      const snapshot = await saveCloudFileSnapshot(buildId, userId, {
        versionId: typeof versionId === 'string' ? versionId : undefined,
        reason,
        command: typeof command === 'string' ? command : '',
        files,
      })
      res.json(snapshot)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to save snapshot'
      res.status(500).json({ error: message })
    }
  })

  app.get('/api/studio/files/:buildId/snapshots/:versionId', requireUserId, async (req, res) => {
    if (!isDbConfigured()) {
      res.status(503).json({ error: 'Database not configured' })
      return
    }
    const userId = (req as AuthedRequest).userId
    try {
      const snapshot = await getCloudSnapshotByVersionId(
        req.params.buildId,
        userId,
        req.params.versionId,
      )
      if (!snapshot) {
        res.status(404).json({ error: 'Snapshot not found' })
        return
      }
      res.json(snapshot)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load snapshot'
      res.status(500).json({ error: message })
    }
  })
}
