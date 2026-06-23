import type { Build } from '../src/types/build.js'
import type { User } from '../src/types/user.js'
import { getPool } from './db.js'

interface BuildRow {
  id: string
  user_id: string
  name: string
  original_idea: string
  execution_system?: Build['executionSystem']
  workspace?: Build['workspace']
  data?: {
    executionSystem?: Build['executionSystem']
    execution_system?: Build['executionSystem']
    workspace?: Build['workspace']
  }
  created_at: Date
  updated_at: Date
}

function extractPayload(row: BuildRow): {
  executionSystem: Build['executionSystem']
  workspace: Build['workspace']
} {
  const data = row.data ?? {}
  const executionSystem =
    row.execution_system ?? data.executionSystem ?? data.execution_system
  const workspace = row.workspace ?? data.workspace
  if (!executionSystem || !workspace) {
    throw new Error('Build row missing executionSystem or workspace payload')
  }
  return { executionSystem, workspace }
}

function rowToBuild(row: BuildRow): Build {
  const { executionSystem, workspace } = extractPayload(row)
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    originalIdea: row.original_idea,
    executionSystem,
    workspace,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  }
}

const BUILD_SELECT = `id, user_id, name, original_idea,
  execution_system, workspace, data, created_at, updated_at`

export async function upsertUser(user: User): Promise<void> {
  const pool = getPool()
  if (!pool) throw new Error('Database not configured')

  const hasUsers = await pool.query(
    `select 1 from information_schema.tables
     where table_schema = 'public' and table_name = 'users'`,
  )
  if (!hasUsers.rowCount) return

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
    `SELECT ${BUILD_SELECT}
     FROM builds
     WHERE user_id = $1
     ORDER BY updated_at DESC`,
    [userId],
  )

  return result.rows.map(rowToBuild)
}

export async function upsertBuild(build: Build): Promise<Build> {
  const pool = getPool()
  if (!pool) throw new Error('Database not configured')

  const data = {
    executionSystem: build.executionSystem,
    workspace: build.workspace,
  }

  const result = await pool.query<BuildRow>(
    `INSERT INTO builds (id, user_id, name, original_idea, mode, data, execution_system, workspace, created_at, updated_at)
     VALUES ($1, $2, $3, $4, 'idea', $5::jsonb, $6::jsonb, $7::jsonb, $8, $9)
     ON CONFLICT (id) DO UPDATE SET
       name = EXCLUDED.name,
       original_idea = EXCLUDED.original_idea,
       data = EXCLUDED.data,
       execution_system = EXCLUDED.execution_system,
       workspace = EXCLUDED.workspace,
       updated_at = EXCLUDED.updated_at
     RETURNING ${BUILD_SELECT}`,
    [
      build.id,
      build.userId,
      build.name,
      build.originalIdea,
      JSON.stringify(data),
      JSON.stringify(build.executionSystem),
      JSON.stringify(build.workspace),
      build.createdAt,
      build.updatedAt,
    ],
  )

  return rowToBuild(result.rows[0])
}

export async function insertBuild(build: Build): Promise<Build> {
  return upsertBuild(build)
}

export async function updateBuildRecord(build: Build): Promise<Build> {
  return upsertBuild(build)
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

  const hasUsers = await pool.query(
    `select 1 from information_schema.tables
     where table_schema = 'public' and table_name = 'users'`,
  )
  if (hasUsers.rowCount) {
    await pool.query('TRUNCATE builds, users RESTART IDENTITY CASCADE')
  } else {
    await pool.query('TRUNCATE builds RESTART IDENTITY CASCADE')
  }
}
