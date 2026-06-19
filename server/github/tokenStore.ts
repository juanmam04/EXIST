import { getPool, isDbConfigured } from '../db.js'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const STORE_PATH = path.join(__dirname, '../../.data/github-tokens.json')

export interface StoredGitHubToken {
  accessToken: string
  githubUser: string
  scopes: string[]
  connectedAt: string
}

type TokenMap = Record<string, StoredGitHubToken>

let tableReady = false

function isVercelProduction(): boolean {
  return process.env.VERCEL === '1'
}

function assertTokenStorageAvailable(): void {
  if (isVercelProduction() && !isDbConfigured()) {
    throw new Error(
      'DATABASE_URL is required on Vercel to persist GitHub connections. Add it in project settings.',
    )
  }
}

async function ensureTable(): Promise<void> {
  if (tableReady || !isDbConfigured()) return
  const pool = getPool()
  if (!pool) throw new Error('Database pool unavailable for GitHub tokens')
  await pool.query(`
    CREATE TABLE IF NOT EXISTS github_tokens (
      user_id TEXT PRIMARY KEY,
      access_token TEXT NOT NULL,
      github_user TEXT NOT NULL,
      scopes TEXT[] NOT NULL DEFAULT '{}',
      connected_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `)
  tableReady = true
}

function ensureFileStore(): void {
  const dir = path.dirname(STORE_PATH)
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
  if (!fs.existsSync(STORE_PATH)) fs.writeFileSync(STORE_PATH, '{}', 'utf8')
}

function readFileAll(): TokenMap {
  ensureFileStore()
  try {
    return JSON.parse(fs.readFileSync(STORE_PATH, 'utf8')) as TokenMap
  } catch {
    return {}
  }
}

function writeFileAll(map: TokenMap): void {
  ensureFileStore()
  fs.writeFileSync(STORE_PATH, JSON.stringify(map, null, 2), 'utf8')
}

export function isGitHubTokenStoragePersistent(): boolean {
  return isDbConfigured() || !isVercelProduction()
}

export async function getGitHubToken(userId: string): Promise<StoredGitHubToken | null> {
  if (isDbConfigured()) {
    await ensureTable()
    const pool = getPool()
    if (!pool) return null
    const { rows } = await pool.query<{
      access_token: string
      github_user: string
      scopes: string[]
      connected_at: Date
    }>('SELECT access_token, github_user, scopes, connected_at FROM github_tokens WHERE user_id = $1', [userId])
    const row = rows[0]
    if (!row) return null
    return {
      accessToken: row.access_token,
      githubUser: row.github_user,
      scopes: row.scopes ?? [],
      connectedAt: row.connected_at.toISOString(),
    }
  }
  return readFileAll()[userId] ?? null
}

export async function setGitHubToken(userId: string, token: StoredGitHubToken): Promise<void> {
  assertTokenStorageAvailable()

  if (isDbConfigured()) {
    await ensureTable()
    const pool = getPool()
    if (!pool) throw new Error('Database pool unavailable while saving GitHub token')
    await pool.query(
      `INSERT INTO github_tokens (user_id, access_token, github_user, scopes, connected_at)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id) DO UPDATE SET
         access_token = EXCLUDED.access_token,
         github_user = EXCLUDED.github_user,
         scopes = EXCLUDED.scopes,
         connected_at = EXCLUDED.connected_at`,
      [userId, token.accessToken, token.githubUser, token.scopes, token.connectedAt],
    )
    const saved = await getGitHubToken(userId)
    if (!saved?.accessToken) {
      throw new Error('GitHub token was not persisted to the database')
    }
    return
  }

  const map = readFileAll()
  map[userId] = token
  writeFileAll(map)
}

export async function deleteGitHubToken(userId: string): Promise<void> {
  if (isDbConfigured()) {
    await ensureTable()
    const pool = getPool()
    if (!pool) throw new Error('Database pool unavailable while deleting GitHub token')
    await pool.query('DELETE FROM github_tokens WHERE user_id = $1', [userId])
    return
  }
  const map = readFileAll()
  delete map[userId]
  writeFileAll(map)
}
