import type { Express, Response } from 'express'
import type { AuthedRequest } from './authMiddleware.js'

/**
 * GitHub API routes — tokens must stay server-side when real integration ships.
 * Current implementation returns 501 until OAuth/App installation is configured.
 */
export function registerGitHubRoutes(app: Express): void {
  app.post('/api/github/connect', (_req: AuthedRequest, res: Response) => {
    res.status(501).json({
      error: 'GitHub connect not configured',
      hint: 'Set GITHUB_CLIENT_ID and server-side token storage. Client uses mock adapter until then.',
    })
  })

  app.get('/api/github/repos', (_req: AuthedRequest, res: Response) => {
    res.status(501).json({ error: 'GitHub repos not configured' })
  })

  app.post('/api/github/repos', (_req: AuthedRequest, res: Response) => {
    res.status(501).json({ error: 'GitHub create repo not configured' })
  })

  app.post('/api/github/builds/:buildId/connect-repo', (_req: AuthedRequest, res: Response) => {
    res.status(501).json({ error: 'Connect repo not configured' })
  })

  app.post('/api/github/builds/:buildId/create-branch', (_req: AuthedRequest, res: Response) => {
    res.status(501).json({ error: 'Create branch not configured' })
  })

  app.post('/api/github/builds/:buildId/commit', (_req: AuthedRequest, res: Response) => {
    res.status(501).json({ error: 'Commit not configured' })
  })

  app.post('/api/github/builds/:buildId/pull-request', (_req: AuthedRequest, res: Response) => {
    res.status(501).json({ error: 'Pull request not configured' })
  })
}
