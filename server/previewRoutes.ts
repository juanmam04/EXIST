import type { Express } from 'express'
import { getPreviewStatus, getPreviewLogs, stopPreview, syncPreview } from './preview/previewManager.js'
import { bundlePreviewProject, buildPreviewHtml } from './preview/bundleProject.js'

export function registerPreviewRoutes(app: Express): void {
  app.post('/api/preview/bundle', async (req, res) => {
    const files = req.body?.files as Record<string, string> | undefined
    const title = typeof req.body?.title === 'string' ? req.body.title : 'Preview'

    if (!files || typeof files !== 'object' || !Object.keys(files).length) {
      res.status(400).json({ error: 'files object required' })
      return
    }

    try {
      const { js, css } = await bundlePreviewProject({ files })
      res.json({ ok: true, js, css, html: buildPreviewHtml(js, css, title) })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Preview bundle failed'
      res.status(500).json({ error: message })
    }
  })

  app.post('/api/preview/:buildId/sync', async (req, res) => {
    const buildId = req.params.buildId
    const files = req.body?.files as { path: string; content: string }[] | undefined

    if (!buildId?.trim()) {
      res.status(400).json({ error: 'buildId required' })
      return
    }
    if (!Array.isArray(files) || files.length === 0) {
      res.status(400).json({ error: 'files array required' })
      return
    }

    const result = await syncPreview({ buildId, files })
    if (!result.ok) {
      res.status(500).json({ error: result.error ?? 'Preview sync failed' })
      return
    }

    res.json(result)
  })

  app.get('/api/preview/:buildId', (req, res) => {
    const status = getPreviewStatus(req.params.buildId)
    if (!status) {
      res.status(404).json({ error: 'No active preview' })
      return
    }
    res.json(status)
  })

  app.get('/api/preview/:buildId/logs', (req, res) => {
    res.json({ logs: getPreviewLogs(req.params.buildId) })
  })

  app.delete('/api/preview/:buildId', (req, res) => {
    stopPreview(req.params.buildId)
    res.json({ ok: true })
  })
}
