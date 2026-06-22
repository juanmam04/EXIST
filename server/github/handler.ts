import {
  buildOAuthUrl,
  commitMultipleFilesForUser,
  connectUserFromCode,
  connectionForUser,
  createBranchForUser,
  createPullRequestForUser,
  createUserRepo,
  disconnectUser,
  getLatestCommitOnBranch,
  inspectUserRepo,
  fetchRepoSourceFilesForUser,
  listUserRepos,
} from './client.js'
import { isGitHubConfigured } from './config.js'
import { decodeOAuthState } from './oauthState.js'
import { isGitHubTokenStoragePersistent } from './tokenStore.js'

export interface GitHubHandlerRequest {
  method: string
  path: string
  userId?: string | null
  query?: Record<string, string | string[] | undefined>
  body?: unknown
}

export type GitHubHandlerResult =
  | { kind: 'json'; status: number; body: unknown }
  | { kind: 'redirect'; status: number; location: string }
  | { kind: 'text'; status: number; body: string }

function q(query: GitHubHandlerRequest['query'], key: string): string {
  const v = query?.[key]
  return typeof v === 'string' ? v : Array.isArray(v) ? (v[0] ?? '') : ''
}

function readBodyRecord(body: unknown): Record<string, unknown> {
  if (body && typeof body === 'object' && !Array.isArray(body)) return body as Record<string, unknown>
  return {}
}

function requireAuth(userId: string | null | undefined): string {
  if (!userId?.trim()) throw Object.assign(new Error('Missing X-User-Id header.'), { status: 401 })
  return userId.trim()
}

export async function handleGitHubRequest(req: GitHubHandlerRequest): Promise<GitHubHandlerResult> {
  const method = req.method.toUpperCase()
  const path = req.path.replace(/^\/+/, '').replace(/\/+$/, '')
  const body = readBodyRecord(req.body)

  if (path === 'status' && method === 'GET') {
    return {
      kind: 'json',
      status: 200,
      body: {
        configured: isGitHubConfigured(),
        persistentStorage: isGitHubTokenStoragePersistent(),
      },
    }
  }

  if (path === 'connection' && method === 'GET') {
    const userId = requireAuth(req.userId)
    const conn = await connectionForUser(userId)
    return { kind: 'json', status: 200, body: { ...conn, configured: isGitHubConfigured() } }
  }

  if (path === 'oauth/url' && method === 'POST') {
    if (!isGitHubConfigured()) {
      return { kind: 'json', status: 503, body: { error: 'GitHub OAuth not configured on server' } }
    }
    const userId = requireAuth(req.userId)
    const returnTo = typeof body.returnTo === 'string' ? body.returnTo : undefined
    return { kind: 'json', status: 200, body: { url: buildOAuthUrl(userId, returnTo) } }
  }

  if (path === 'oauth/callback' && method === 'GET') {
    if (!isGitHubConfigured()) {
      return { kind: 'text', status: 503, body: 'GitHub OAuth not configured' }
    }
    const code = q(req.query, 'code')
    const stateRaw = q(req.query, 'state')
    const state = decodeOAuthState(stateRaw)
    if (!code || !state) {
      return { kind: 'redirect', status: 302, location: `${state?.returnTo ?? '/'}?github=error&reason=oauth` }
    }
    try {
      await connectUserFromCode(state.userId, code)
      const sep = state.returnTo.includes('?') ? '&' : '?'
      return { kind: 'redirect', status: 302, location: `${state.returnTo}${sep}github=connected` }
    } catch (e) {
      const msg = encodeURIComponent(e instanceof Error ? e.message : 'oauth_failed')
      const sep = state.returnTo.includes('?') ? '&' : '?'
      return { kind: 'redirect', status: 302, location: `${state.returnTo}${sep}github=error&reason=${msg}` }
    }
  }

  if (path === 'disconnect' && method === 'POST') {
    const userId = requireAuth(req.userId)
    await disconnectUser(userId)
    return { kind: 'json', status: 200, body: await connectionForUser(userId) }
  }

  if (path === 'repos/list' && method === 'POST') {
    try {
      const userId = requireAuth(req.userId)
      const query = typeof body.query === 'string' ? body.query : undefined
      const repos = await listUserRepos(userId, query)
      return { kind: 'json', status: 200, body: { repos } }
    } catch (e) {
      return { kind: 'json', status: 400, body: { error: e instanceof Error ? e.message : 'Failed to list repos' } }
    }
  }

  if (path === 'repos' && method === 'POST') {
    try {
      const userId = requireAuth(req.userId)
      const name = typeof body.name === 'string' ? body.name.trim() : ''
      const visibility = body.visibility === 'public' ? 'public' : 'private'
      if (!name) return { kind: 'json', status: 400, body: { error: 'Repository name required' } }
      const repo = await createUserRepo(userId, {
        name,
        visibility,
        description: typeof body.description === 'string' ? body.description : undefined,
        initializeWithReadme: Boolean(body.initializeWithReadme),
        addGitignore: Boolean(body.addGitignore),
      })
      return { kind: 'json', status: 200, body: repo }
    } catch (e) {
      return { kind: 'json', status: 400, body: { error: e instanceof Error ? e.message : 'Failed to create repo' } }
    }
  }

  if (path === 'repos/inspect' && method === 'POST') {
    try {
      const userId = requireAuth(req.userId)
      const owner = typeof body.owner === 'string' ? body.owner : ''
      const name = typeof body.name === 'string' ? body.name : ''
      if (!owner || !name) return { kind: 'json', status: 400, body: { error: 'owner and name required' } }
      const inspection = await inspectUserRepo(userId, owner, name)
      return { kind: 'json', status: 200, body: inspection }
    } catch (e) {
      return { kind: 'json', status: 400, body: { error: e instanceof Error ? e.message : 'Failed to inspect repo' } }
    }
  }

  if (path === 'repos/import-source' && method === 'POST') {
    try {
      const userId = requireAuth(req.userId)
      const owner = typeof body.owner === 'string' ? body.owner : ''
      const name = typeof body.name === 'string' ? body.name : ''
      const branch = typeof body.branch === 'string' ? body.branch : undefined
      if (!owner || !name) return { kind: 'json', status: 400, body: { error: 'owner and name required' } }
      const result = await fetchRepoSourceFilesForUser(userId, owner, name, branch)
      return { kind: 'json', status: 200, body: result }
    } catch (e) {
      return { kind: 'json', status: 400, body: { error: e instanceof Error ? e.message : 'Failed to import repo files' } }
    }
  }

  if (path === 'repos/latest-commit' && method === 'POST') {
    try {
      const userId = requireAuth(req.userId)
      const owner = typeof body.owner === 'string' ? body.owner : ''
      const repo = typeof body.repo === 'string' ? body.repo : ''
      const branch = typeof body.branch === 'string' ? body.branch : ''
      if (!owner || !repo || !branch) {
        return { kind: 'json', status: 400, body: { error: 'owner, repo, branch required' } }
      }
      const commit = await getLatestCommitOnBranch(userId, owner, repo, branch)
      return { kind: 'json', status: 200, body: { commit } }
    } catch (e) {
      return { kind: 'json', status: 400, body: { error: e instanceof Error ? e.message : 'Failed to read commit' } }
    }
  }

  if (path === 'branches' && method === 'POST') {
    try {
      const userId = requireAuth(req.userId)
      const owner = typeof body.owner === 'string' ? body.owner : ''
      const repo = typeof body.repo === 'string' ? body.repo : ''
      const baseBranch = typeof body.baseBranch === 'string' ? body.baseBranch : ''
      const newBranch = typeof body.newBranch === 'string' ? body.newBranch : ''
      if (!owner || !repo || !baseBranch || !newBranch) {
        return { kind: 'json', status: 400, body: { error: 'owner, repo, baseBranch, newBranch required' } }
      }
      const result = await createBranchForUser(userId, owner, repo, baseBranch, newBranch)
      return { kind: 'json', status: 200, body: result }
    } catch (e) {
      return { kind: 'json', status: 400, body: { error: e instanceof Error ? e.message : 'Failed to create branch' } }
    }
  }

  if (path === 'commits' && method === 'POST') {
    try {
      const userId = requireAuth(req.userId)
      const owner = typeof body.owner === 'string' ? body.owner : ''
      const repo = typeof body.repo === 'string' ? body.repo : ''
      const branch = typeof body.branch === 'string' ? body.branch : ''
      const message = typeof body.message === 'string' ? body.message : ''
      const files = body.files
      if (!owner || !repo || !branch || !message || !Array.isArray(files)) {
        return { kind: 'json', status: 400, body: { error: 'owner, repo, branch, message, files required' } }
      }
      const safeFiles = files
        .filter((f: { path?: string; content?: string }) => typeof f.path === 'string' && typeof f.content === 'string')
        .map((f: { path: string; content: string }) => ({ path: f.path, content: f.content }))
      const result = await commitMultipleFilesForUser(userId, owner, repo, branch, message, safeFiles)
      return { kind: 'json', status: 200, body: { ...result, mock: false } }
    } catch (e) {
      return { kind: 'json', status: 400, body: { error: e instanceof Error ? e.message : 'Failed to commit' } }
    }
  }

  if (path === 'pull-requests' && method === 'POST') {
    try {
      const userId = requireAuth(req.userId)
      const owner = typeof body.owner === 'string' ? body.owner : ''
      const repo = typeof body.repo === 'string' ? body.repo : ''
      const title = typeof body.title === 'string' ? body.title : ''
      const head = typeof body.head === 'string' ? body.head : ''
      const base = typeof body.base === 'string' ? body.base : ''
      if (!owner || !repo || !title || !head || !base) {
        return { kind: 'json', status: 400, body: { error: 'owner, repo, title, head, base required' } }
      }
      const pr = await createPullRequestForUser(userId, owner, repo, {
        title,
        body: typeof body.body === 'string' ? body.body : '',
        head,
        base,
      })
      return { kind: 'json', status: 200, body: { ...pr, mock: false } }
    } catch (e) {
      return { kind: 'json', status: 400, body: { error: e instanceof Error ? e.message : 'Failed to create PR' } }
    }
  }

  if (path === 'connect' && method === 'POST') {
    if (!isGitHubConfigured()) {
      return { kind: 'json', status: 503, body: { error: 'GitHub not configured' } }
    }
    const userId = requireAuth(req.userId)
    return {
      kind: 'json',
      status: 200,
      body: { ...(await connectionForUser(userId)), configured: true, oauthUrl: buildOAuthUrl(userId) },
    }
  }

  return { kind: 'json', status: 404, body: { error: 'Not found' } }
}

type GitHubHandlerResponse = {
  status: (code: number) => GitHubHandlerResponse & {
    json?: (body: unknown) => void
    send?: (body: string) => void
    redirect?: (url: string) => void
    end?: () => void
  }
  redirect?: (status: number, url: string) => void
  setHeader?: (name: string, value: string) => void
  end?: () => void
}

export function applyGitHubHandlerResult(res: GitHubHandlerResponse, result: GitHubHandlerResult): void {
  if (result.kind === 'redirect') {
    if (typeof res.redirect === 'function') {
      res.redirect(result.status, result.location)
      return
    }
    const chained = res.status(result.status)
    if (typeof chained.redirect === 'function') {
      chained.redirect(result.location)
      return
    }
    res.setHeader?.('Location', result.location)
    if (typeof chained.end === 'function') chained.end()
    else res.end?.()
    return
  }
  if (result.kind === 'text') {
    const chained = res.status(result.status)
    if (typeof chained.send === 'function') chained.send(result.body)
    else res.end?.(result.body)
    return
  }
  const chained = res.status(result.status)
  if (typeof chained.json === 'function') chained.json(result.body)
  else res.end?.(JSON.stringify(result.body))
}
