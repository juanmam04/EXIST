import type { Express, Request, Response } from 'express'
import type { AuthedRequest } from './authMiddleware.js'
import { requireUserId } from './authMiddleware.js'
import { applyGitHubHandlerResult, handleGitHubRequest } from './github/handler.js'

function authed(req: Request, res: Response, next: () => void) {
  requireUserId(req, res, next)
}

function mount(
  app: Express,
  method: 'get' | 'post',
  route: string,
  needsAuth: boolean,
  pathKey: string,
) {
  const handler = async (req: Request, res: Response) => {
    const userId = needsAuth ? (req as AuthedRequest).userId : req.header('x-user-id')?.trim() || null
    const result = await handleGitHubRequest({
      method: method.toUpperCase(),
      path: pathKey,
      userId,
      query: req.query as Record<string, string | string[] | undefined>,
      body: req.body,
    })
    applyGitHubHandlerResult(res, result)
  }
  if (needsAuth) app[method](route, authed, handler)
  else app[method](route, handler)
}

export function registerGitHubRoutes(app: Express): void {
  mount(app, 'get', '/api/github/status', false, 'status')
  mount(app, 'get', '/api/github/connection', true, 'connection')
  mount(app, 'post', '/api/github/oauth/url', true, 'oauth/url')
  mount(app, 'get', '/api/github/oauth/callback', false, 'oauth/callback')
  mount(app, 'post', '/api/github/disconnect', true, 'disconnect')
  mount(app, 'post', '/api/github/repos/list', true, 'repos/list')
  mount(app, 'post', '/api/github/repos', true, 'repos')
  mount(app, 'post', '/api/github/repos/inspect', true, 'repos/inspect')
  mount(app, 'post', '/api/github/repos/import-source', true, 'repos/import-source')
  mount(app, 'post', '/api/github/repos/latest-commit', true, 'repos/latest-commit')
  mount(app, 'post', '/api/github/branches', true, 'branches')
  mount(app, 'post', '/api/github/commits', true, 'commits')
  mount(app, 'post', '/api/github/pull-requests', true, 'pull-requests')
  mount(app, 'post', '/api/github/connect', true, 'connect')
}
