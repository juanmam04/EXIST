import type { Express } from 'express'
import { requireUserId } from './authMiddleware.js'
import { deployToVercel, isVercelDeployConfigured } from './vercelDeploy.js'

export function registerDeployRoutes(app: Express): void {
  app.get('/api/deploy/status', (_req, res) => {
    res.json({
      configured: isVercelDeployConfigured(),
      provider: 'vercel',
    })
  })

  app.post('/api/deploy/vercel', requireUserId, async (req, res) => {
    const buildName = typeof req.body?.buildName === 'string' ? req.body.buildName : 'exist-build'
    const files = req.body?.files as { path: string; content: string }[] | undefined

    if (!Array.isArray(files) || files.length === 0) {
      res.status(400).json({ error: 'files array required' })
      return
    }

    if (files.length > 100) {
      res.status(400).json({ error: 'Too many files (max 100)' })
      return
    }

    try {
      const result = await deployToVercel(buildName, files)
      res.json(result)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Deploy failed'
      console.error('[EXIST] Vercel deploy:', message)
      res.status(500).json({ error: message })
    }
  })
}
