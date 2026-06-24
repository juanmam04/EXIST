import type { ExecutionBlueprint } from '../src/types/executionBlueprint.js'
import type { Build } from '../src/types/build.js'
import { getPool } from './db.js'
import type { ProgressBuildContext, ProgressOutputs, ProgressUpdateRecord } from '../src/lib/progress-writer/types.js'

interface ProgressUpdateRow {
  id: string
  build_id: string
  user_id: string
  raw_input: string
  tone: string
  voice: string | null
  outputs: ProgressOutputs
  created_at: Date
}

interface BuildRowForProgress {
  id: string
  user_id: string
  name: string
  execution_system: Build['executionSystem'] | null
  workspace: Build['workspace'] | null
  data: {
    blueprint?: ExecutionBlueprint
    executionSystem?: Build['executionSystem']
    workspace?: Build['workspace']
  } | null
}

function rowToRecord(row: ProgressUpdateRow): ProgressUpdateRecord {
  return {
    id: row.id,
    build_id: row.build_id,
    raw_input: row.raw_input,
    tone: row.tone,
    voice: row.voice,
    outputs: row.outputs,
    created_at: row.created_at.toISOString(),
  }
}

export async function assertBuildOwner(buildId: string, userId: string): Promise<void> {
  const pool = getPool()
  if (!pool) throw new Error('Database not configured')

  const check = await pool.query(
    `select 1 from public.builds where id = $1 and user_id = $2`,
    [buildId, userId],
  )
  if (!check.rowCount) throw new Error('Build not found')
}

export function extractProgressBuildContext(row: BuildRowForProgress): ProgressBuildContext {
  const data = row.data ?? {}
  const blueprint = data.blueprint
  const executionSystem =
    row.execution_system ?? data.executionSystem ?? data.executionSystem
  const workspace = row.workspace ?? data.workspace

  const nextActions =
    blueprint?.next_actions ??
    executionSystem?.nextActions ??
    (workspace?.nextAction ? [workspace.nextAction] : [])

  return {
    build_name: row.name,
    product_promise:
      blueprint?.product_promise ??
      executionSystem?.product?.thesis ??
      executionSystem?.whatYoureBuilding ??
      '',
    target_user:
      blueprint?.target_user ?? executionSystem?.product?.targetUser ?? '',
    stage: blueprint?.stage ?? workspace?.stage ?? '',
    next_actions: nextActions.filter(Boolean).join('; '),
    launch_angle:
      blueprint?.launch_plan?.angle ?? executionSystem?.launch?.positioning ?? '',
  }
}

export async function getBuildContextForProgress(
  buildId: string,
  userId: string,
): Promise<ProgressBuildContext | null> {
  const pool = getPool()
  if (!pool) throw new Error('Database not configured')

  const result = await pool.query<BuildRowForProgress>(
    `select id, user_id, name, execution_system, workspace, data
     from public.builds
     where id = $1 and user_id = $2`,
    [buildId, userId],
  )

  if (!result.rowCount) return null
  return extractProgressBuildContext(result.rows[0])
}

export async function insertProgressUpdate(params: {
  buildId: string
  userId: string
  rawInput: string
  tone: string
  voice: string | null
  outputs: ProgressOutputs
}): Promise<ProgressUpdateRecord> {
  await assertBuildOwner(params.buildId, params.userId)
  const pool = getPool()
  if (!pool) throw new Error('Database not configured')

  const result = await pool.query<ProgressUpdateRow>(
    `insert into public.progress_updates (build_id, user_id, raw_input, tone, voice, outputs)
     values ($1, $2, $3, $4, $5, $6::jsonb)
     returning id, build_id, user_id, raw_input, tone, voice, outputs, created_at`,
    [
      params.buildId,
      params.userId,
      params.rawInput,
      params.tone,
      params.voice,
      JSON.stringify(params.outputs),
    ],
  )

  return rowToRecord(result.rows[0])
}

export async function listProgressUpdates(
  buildId: string,
  userId: string,
): Promise<ProgressUpdateRecord[]> {
  await assertBuildOwner(buildId, userId)
  const pool = getPool()
  if (!pool) throw new Error('Database not configured')

  const result = await pool.query<ProgressUpdateRow>(
    `select id, build_id, user_id, raw_input, tone, voice, outputs, created_at
     from public.progress_updates
     where build_id = $1 and user_id = $2
     order by created_at desc`,
    [buildId, userId],
  )

  return result.rows.map(rowToRecord)
}

export async function deleteProgressUpdate(
  buildId: string,
  userId: string,
  progressUpdateId: string,
): Promise<boolean> {
  await assertBuildOwner(buildId, userId)
  const pool = getPool()
  if (!pool) throw new Error('Database not configured')

  const result = await pool.query(
    `delete from public.progress_updates
     where id = $1 and build_id = $2 and user_id = $3`,
    [progressUpdateId, buildId, userId],
  )

  return (result.rowCount ?? 0) > 0
}

/** Hook for future Pro usage metering — count each AI generation event. */
export function recordProgressUsageEvent(_userId: string, _buildId: string): void {
  // Intentionally empty — wire to billing/analytics later.
}
