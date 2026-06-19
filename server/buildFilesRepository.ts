import { getPool } from './db.js'

export interface CloudProjectFile {
  path: string
  content: string
  language?: string
  updatedAt?: string
}

export interface CloudFileSnapshot {
  id: string
  buildId: string
  versionId?: string
  reason: string
  command: string
  files: CloudProjectFile[]
  createdAt: string
}

async function assertBuildOwner(buildId: string, userId: string): Promise<void> {
  const pool = getPool()
  if (!pool) throw new Error('Database not configured')

  const check = await pool.query(
    `select 1 from public.builds where id = $1 and user_id = $2`,
    [buildId, userId],
  )
  if (!check.rowCount) throw new Error('Build not found')
}

export async function listCloudBuildFiles(
  buildId: string,
  userId: string,
): Promise<CloudProjectFile[]> {
  await assertBuildOwner(buildId, userId)
  const pool = getPool()
  if (!pool) throw new Error('Database not configured')

  const result = await pool.query<{ path: string; content: string; language: string | null; updated_at: Date }>(
    `select path, content, language, updated_at
     from public.build_project_files
     where build_id = $1 and user_id = $2
     order by path`,
    [buildId, userId],
  )

  return result.rows.map((r) => ({
    path: r.path,
    content: r.content,
    language: r.language ?? undefined,
    updatedAt: r.updated_at.toISOString(),
  }))
}

export async function upsertCloudBuildFiles(
  buildId: string,
  userId: string,
  files: CloudProjectFile[],
): Promise<number> {
  await assertBuildOwner(buildId, userId)
  const pool = getPool()
  if (!pool) throw new Error('Database not configured')

  const client = await pool.connect()
  try {
    await client.query('begin')
    for (const file of files) {
      await client.query(
        `insert into public.build_project_files (build_id, user_id, path, content, language, updated_at)
         values ($1, $2, $3, $4, $5, now())
         on conflict (build_id, path) do update set
           content = excluded.content,
           language = excluded.language,
           updated_at = now()`,
        [buildId, userId, file.path, file.content, file.language ?? null],
      )
    }
    await client.query('commit')
    return files.length
  } catch (e) {
    await client.query('rollback')
    throw e
  } finally {
    client.release()
  }
}

export async function deleteCloudBuildFile(
  buildId: string,
  userId: string,
  path: string,
): Promise<void> {
  await assertBuildOwner(buildId, userId)
  const pool = getPool()
  if (!pool) throw new Error('Database not configured')
  await pool.query(
    `delete from public.build_project_files where build_id = $1 and user_id = $2 and path = $3`,
    [buildId, userId, path],
  )
}

export async function saveCloudFileSnapshot(
  buildId: string,
  userId: string,
  snapshot: {
    versionId?: string
    reason: string
    command: string
    files: CloudProjectFile[]
  },
): Promise<CloudFileSnapshot> {
  await assertBuildOwner(buildId, userId)
  const pool = getPool()
  if (!pool) throw new Error('Database not configured')

  const result = await pool.query<{
    id: string
    build_id: string
    version_id: string | null
    reason: string
    command: string
    files: CloudProjectFile[]
    created_at: Date
  }>(
    `insert into public.build_file_snapshots (build_id, user_id, version_id, reason, command, files)
     values ($1, $2, $3, $4, $5, $6::jsonb)
     returning id, build_id, version_id, reason, command, files, created_at`,
    [
      buildId,
      userId,
      snapshot.versionId ?? null,
      snapshot.reason,
      snapshot.command,
      JSON.stringify(snapshot.files.map((f) => ({ path: f.path, content: f.content }))),
    ],
  )

  const row = result.rows[0]
  return {
    id: row.id,
    buildId: row.build_id,
    versionId: row.version_id ?? undefined,
    reason: row.reason,
    command: row.command,
    files: row.files,
    createdAt: row.created_at.toISOString(),
  }
}

export async function getCloudSnapshotByVersionId(
  buildId: string,
  userId: string,
  versionId: string,
): Promise<CloudFileSnapshot | null> {
  await assertBuildOwner(buildId, userId)
  const pool = getPool()
  if (!pool) throw new Error('Database not configured')

  const result = await pool.query<{
    id: string
    build_id: string
    version_id: string | null
    reason: string
    command: string
    files: CloudProjectFile[]
    created_at: Date
  }>(
    `select id, build_id, version_id, reason, command, files, created_at
     from public.build_file_snapshots
     where build_id = $1 and user_id = $2 and version_id = $3
     order by created_at desc
     limit 1`,
    [buildId, userId, versionId],
  )

  const row = result.rows[0]
  if (!row) return null
  return {
    id: row.id,
    buildId: row.build_id,
    versionId: row.version_id ?? undefined,
    reason: row.reason,
    command: row.command,
    files: row.files,
    createdAt: row.created_at.toISOString(),
  }
}
