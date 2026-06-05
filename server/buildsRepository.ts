import type { Build } from '../src/types/build.js'
import type { User } from '../src/types/user.js'
import { getPool } from './db.js'

interface BuildRow {
  id: string
  user_id: string
  name: string
  original_idea: string
  execution_system: Build['executionSystem']
  workspace: Build['workspace']
  created_at: Date
  updated_at: Date
}

function rowToBuild(row: BuildRow): Build {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    originalIdea: row.original_idea,
    executionSystem: row.execution_system,
    workspace: row.workspace,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  }
}

export async function upsertUser(user: User): Promise<void> {
  const pool = getPool()
  if (!pool) throw new Error('Database not configured')

  await pool.query(
    `INSERT INTO users (id, email, name, created_at)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (id) DO UPDATE SET
       email = EXCLUDED.email,
       name = EXCLUDED.name`,
    [user.id, user.email, user.name, user.createdAt],
  )
}

export async function listBuilds(userId: string): Promise<Build[]> {
  const pool = getPool()
  if (!pool) throw new Error('Database not configured')

  const result = await pool.query<BuildRow>(
    `SELECT id, user_id, name, original_idea, execution_system, workspace, created_at, updated_at
     FROM builds
     WHERE user_id = $1
     ORDER BY updated_at DESC`,
    [userId],
  )

  return result.rows.map(rowToBuild)
}

export async function insertBuild(build: Build): Promise<Build> {
  const pool = getPool()
  if (!pool) throw new Error('Database not configured')

  await pool.query(
    `INSERT INTO builds (id, user_id, name, original_idea, execution_system, workspace, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      build.id,
      build.userId,
      build.name,
      build.originalIdea,
      build.executionSystem,
      build.workspace,
      build.createdAt,
      build.updatedAt,
    ],
  )

  return build
}

export async function updateBuildRecord(build: Build): Promise<Build> {
  const pool = getPool()
  if (!pool) throw new Error('Database not configured')

  const result = await pool.query<BuildRow>(
    `UPDATE builds SET
       name = $2,
       original_idea = $3,
       execution_system = $4,
       workspace = $5,
       updated_at = $6
     WHERE id = $1 AND user_id = $7
     RETURNING id, user_id, name, original_idea, execution_system, workspace, created_at, updated_at`,
    [
      build.id,
      build.name,
      build.originalIdea,
      build.executionSystem,
      build.workspace,
      build.updatedAt,
      build.userId,
    ],
  )

  if (!result.rows[0]) throw new Error('Build not found')
  return rowToBuild(result.rows[0])
}

export async function deleteAllBuilds(userId: string): Promise<number> {
  const pool = getPool()
  if (!pool) throw new Error('Database not configured')

  const result = await pool.query('DELETE FROM builds WHERE user_id = $1', [userId])
  return result.rowCount ?? 0
}

export async function resetDatabase(): Promise<void> {
  const pool = getPool()
  if (!pool) throw new Error('Database not configured')

  await pool.query('TRUNCATE builds, users RESTART IDENTITY CASCADE')
}
