import {
  githubCallbackUrl,
  githubClientId,
  githubClientSecret,
  githubDefaultReturnUrl,
  githubOAuthScopes,
} from './config.js'
import { encodeOAuthState } from './oauthState.js'
import { deleteGitHubToken, getGitHubToken, setGitHubToken } from './tokenStore.js'

const GITHUB_API = 'https://api.github.com'

export interface GitHubUser {
  login: string
  name?: string
  avatar_url?: string
}

export interface RepoSummary {
  owner: string
  name: string
  fullName: string
  url: string
  visibility: 'public' | 'private'
  defaultBranch: string
  description?: string
  updatedAt?: string
}

async function gh<T>(token: string, path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${GITHUB_API}${path}`, {
    ...init,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  })
  if (!res.ok) {
    const err = await res.text()
    throw new Error(`GitHub API ${res.status}: ${err.slice(0, 300)}`)
  }
  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}

export function buildOAuthUrl(userId: string, returnTo?: string): string {
  const state = encodeOAuthState({
    userId,
    returnTo: returnTo || githubDefaultReturnUrl(),
    ts: Date.now(),
  })
  const params = new URLSearchParams({
    client_id: githubClientId(),
    scope: githubOAuthScopes(),
    redirect_uri: githubCallbackUrl(),
    state,
  })
  return `https://github.com/login/oauth/authorize?${params}`
}

export async function exchangeOAuthCode(code: string): Promise<{ access_token: string; scope: string }> {
  const res = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: githubClientId(),
      client_secret: githubClientSecret(),
      code,
      redirect_uri: githubCallbackUrl(),
    }),
  })
  if (!res.ok) throw new Error(`GitHub token exchange failed (${res.status})`)
  const data = (await res.json()) as { access_token?: string; scope?: string; error?: string }
  if (!data.access_token) throw new Error(data.error ?? 'GitHub did not return an access token')
  return { access_token: data.access_token, scope: data.scope ?? '' }
}

export async function connectUserFromCode(userId: string, code: string): Promise<GitHubUser> {
  const { access_token, scope } = await exchangeOAuthCode(code)
  const user = await gh<GitHubUser>(access_token, '/user')
  await setGitHubToken(userId, {
    accessToken: access_token,
    githubUser: user.login,
    scopes: scope.split(',').map((s) => s.trim()).filter(Boolean),
    connectedAt: new Date().toISOString(),
  })
  const verified = await connectionForUser(userId)
  if (!verified.connected) {
    throw new Error('GitHub authorized but the token could not be stored. Check DATABASE_URL on Vercel.')
  }
  return user
}

export async function disconnectUser(userId: string): Promise<void> {
  await deleteGitHubToken(userId)
}

export async function connectionForUser(userId: string) {
  const stored = await getGitHubToken(userId)
  if (!stored) {
    return {
      connected: false,
      accessTokenStatus: 'missing' as const,
      scopes: [],
      reposAccess: 'none' as const,
      selectedRepos: [],
      isMock: false,
    }
  }
  return {
    connected: true,
    githubUser: stored.githubUser,
    accessTokenStatus: 'connected' as const,
    scopes: stored.scopes,
    installedAt: stored.connectedAt,
    reposAccess: 'all' as const,
    selectedRepos: [],
    isMock: false,
  }
}

async function requireToken(userId: string): Promise<string> {
  const stored = await getGitHubToken(userId)
  if (!stored?.accessToken) throw new Error('GitHub not connected for this user')
  return stored.accessToken
}

function mapRepo(r: {
  name: string
  full_name: string
  html_url: string
  private: boolean
  default_branch: string
  description?: string | null
  updated_at?: string
  owner: { login: string }
}): RepoSummary {
  return {
    owner: r.owner.login,
    name: r.name,
    fullName: r.full_name,
    url: r.html_url,
    visibility: r.private ? 'private' : 'public',
    defaultBranch: r.default_branch || 'main',
    description: r.description ?? undefined,
    updatedAt: r.updated_at,
  }
}

export async function listUserRepos(userId: string, query?: string): Promise<RepoSummary[]> {
  const token = await requireToken(userId)
  const repos = await gh<
    Array<{
      name: string
      full_name: string
      html_url: string
      private: boolean
      default_branch: string
      description?: string | null
      updated_at?: string
      owner: { login: string }
    }>
  >(token, '/user/repos?per_page=100&sort=updated&affiliation=owner,collaborator,organization_member')
  const mapped = repos.map(mapRepo)
  if (!query?.trim()) return mapped
  const q = query.toLowerCase()
  return mapped.filter((r) => r.fullName.toLowerCase().includes(q) || r.name.toLowerCase().includes(q))
}

export async function createUserRepo(
  userId: string,
  input: {
    name: string
    visibility: 'public' | 'private'
    description?: string
    initializeWithReadme?: boolean
    addGitignore?: boolean
  },
): Promise<RepoSummary> {
  const token = await requireToken(userId)
  const repo = await gh<{
    name: string
    full_name: string
    html_url: string
    private: boolean
    default_branch: string
    description?: string | null
    updated_at?: string
    owner: { login: string }
  }>(token, '/user/repos', {
    method: 'POST',
    body: JSON.stringify({
      name: input.name,
      private: input.visibility === 'private',
      description: input.description,
      auto_init: Boolean(input.initializeWithReadme),
      gitignore_template: input.addGitignore ? 'Node' : undefined,
    }),
  })
  return mapRepo(repo)
}

export async function inspectUserRepo(userId: string, owner: string, name: string) {
  const token = await requireToken(userId)
  const contents = await gh<Array<{ name: string; path: string; type: string }>>(
    token,
    `/repos/${owner}/${name}/contents/`,
  ).catch(() => [] as Array<{ name: string; path: string; type: string }>)

  const names = new Set(contents.map((c) => c.name.toLowerCase()))
  const hasPackageJson = names.has('package.json')
  const hasEnvExample = names.has('.env.example')
  const hasReadme = names.has('readme.md')

  return {
    framework: hasPackageJson ? 'Node / JavaScript' : undefined,
    supportLevel: contents.length === 0 ? ('empty' as const) : hasPackageJson ? ('supported' as const) : ('partial' as const),
    hasPackageJson,
    hasEnvExample,
    hasReadme,
    detectedRoutes: [],
    recommendedAction: contents.length === 0
      ? 'EXIST can initialize this repo.'
      : 'EXIST can create a branch and apply changes safely.',
  }
}

export async function getBranchSha(token: string, owner: string, repo: string, branch: string): Promise<string> {
  const ref = await gh<{ object: { sha: string } }>(token, `/repos/${owner}/${repo}/git/ref/heads/${encodeURIComponent(branch)}`)
  return ref.object.sha
}

export async function createBranchForUser(
  userId: string,
  owner: string,
  repo: string,
  baseBranch: string,
  newBranch: string,
): Promise<{ branch: string }> {
  const token = await requireToken(userId)
  const sha = await getBranchSha(token, owner, repo, baseBranch)
  await gh(token, `/repos/${owner}/${repo}/git/refs`, {
    method: 'POST',
    body: JSON.stringify({ ref: `refs/heads/${newBranch}`, sha }),
  }).catch((e) => {
    if (String(e).includes('422')) return
    throw e
  })
  return { branch: newBranch }
}

export async function commitMultipleFilesForUser(
  userId: string,
  owner: string,
  repo: string,
  branch: string,
  message: string,
  files: { path: string; content: string }[],
): Promise<{ sha: string; branch: string; message: string; url: string }> {
  const token = await requireToken(userId)
  if (!files.length) throw new Error('No files to commit')

  const headSha = await getBranchSha(token, owner, repo, branch)
  const headCommit = await gh<{ tree: { sha: string } }>(token, `/repos/${owner}/${repo}/git/commits/${headSha}`)

  const blobs = await Promise.all(
    files.map(async (f) => {
      const blob = await gh<{ sha: string }>(token, `/repos/${owner}/${repo}/git/blobs`, {
        method: 'POST',
        body: JSON.stringify({ content: f.content, encoding: 'utf-8' }),
      })
      return { path: f.path, sha: blob.sha, mode: '100644' as const, type: 'blob' as const }
    }),
  )

  const tree = await gh<{ sha: string }>(token, `/repos/${owner}/${repo}/git/trees`, {
    method: 'POST',
    body: JSON.stringify({ base_tree: headCommit.tree.sha, tree: blobs }),
  })

  const commit = await gh<{ sha: string; html_url: string }>(token, `/repos/${owner}/${repo}/git/commits`, {
    method: 'POST',
    body: JSON.stringify({
      message,
      tree: tree.sha,
      parents: [headSha],
    }),
  })

  await gh(token, `/repos/${owner}/${repo}/git/refs/heads/${encodeURIComponent(branch)}`, {
    method: 'PATCH',
    body: JSON.stringify({ sha: commit.sha }),
  })

  return {
    sha: commit.sha,
    branch,
    message,
    url: commit.html_url,
  }
}

export async function createPullRequestForUser(
  userId: string,
  owner: string,
  repo: string,
  input: { title: string; body: string; head: string; base: string },
): Promise<{ number: number; title: string; url: string; branch: string }> {
  const token = await requireToken(userId)
  const pr = await gh<{ number: number; title: string; html_url: string; head: { ref: string } }>(
    token,
    `/repos/${owner}/${repo}/pulls`,
    {
      method: 'POST',
      body: JSON.stringify({
        title: input.title,
        body: input.body,
        head: input.head,
        base: input.base,
      }),
    },
  )
  return {
    number: pr.number,
    title: pr.title,
    url: pr.html_url,
    branch: pr.head.ref,
  }
}

export async function getLatestCommitOnBranch(
  userId: string,
  owner: string,
  repo: string,
  branch: string,
): Promise<{ sha: string; message: string; url: string } | null> {
  const token = await requireToken(userId)
  try {
    const ref = await gh<{ object: { sha: string; url: string } }>(
      token,
      `/repos/${owner}/${repo}/git/ref/heads/${encodeURIComponent(branch)}`,
    )
    const commit = await gh<{ sha: string; message: string; html_url: string }>(
      token,
      `/repos/${owner}/${repo}/git/commits/${ref.object.sha}`,
    )
    return { sha: commit.sha, message: commit.message, url: commit.html_url }
  } catch {
    return null
  }
}
