import { apiUrl } from '../../lib/api'
import { STUDIO_CAPABILITIES } from '../../lib/studioConfig'
import { isSupabaseConfigured } from '../../lib/supabase'
import { checkApiDb } from '../buildsApi'
import * as localFiles from './projectFileService'

let cloudEnabled: boolean | null = null

async function isCloudEnabled(): Promise<boolean> {
  if (!STUDIO_CAPABILITIES.cloudFileStorage) {
    cloudEnabled = false
    return false
  }
  if (cloudEnabled !== null) return cloudEnabled
  if (!isSupabaseConfigured()) {
    cloudEnabled = false
    return false
  }
  try {
    cloudEnabled = await checkApiDb()
  } catch {
    cloudEnabled = false
  }
  return cloudEnabled ?? false
}

function headers(userId: string) {
  return {
    'Content-Type': 'application/json',
    'X-User-Id': userId,
  }
}

export async function fetchCloudFiles(
  buildId: string,
  userId: string,
): Promise<{ path: string; content: string; language?: string; updatedAt?: string }[]> {
  if (!(await isCloudEnabled())) return []
  const res = await fetch(apiUrl(`/api/studio/files/${buildId}`), { headers: headers(userId) })
  if (!res.ok) return []
  const data = (await res.json()) as {
    files?: { path: string; content: string; language?: string; updatedAt?: string }[]
  }
  return data.files ?? []
}

export async function pushCloudFiles(
  buildId: string,
  userId: string,
  files: { path: string; content: string }[],
): Promise<boolean> {
  if (!files.length || !userId.trim()) return false
  try {
    const res = await fetch(apiUrl(`/api/studio/files/${buildId}`), {
      method: 'PUT',
      headers: headers(userId),
      body: JSON.stringify({ files }),
      credentials: 'same-origin',
      cache: 'no-store',
      signal: AbortSignal.timeout(45_000),
    })
    if (!res.ok) {
      console.warn('[EXIST] Cloud file push failed:', res.status, await res.text().catch(() => ''))
      return false
    }
    return true
  } catch (err) {
    console.warn('[EXIST] Cloud file push error:', err)
    return false
  }
}

export async function saveCloudSnapshot(
  buildId: string,
  userId: string,
  snapshot: {
    versionId?: string
    reason: string
    command: string
    files: { path: string; content: string }[]
  },
): Promise<void> {
  if (!(await isCloudEnabled())) return
  await fetch(apiUrl(`/api/studio/files/${buildId}/snapshots`), {
    method: 'POST',
    headers: headers(userId),
    body: JSON.stringify(snapshot),
  })
}

/** Hydrate localStorage from cloud when local is empty or cloud is newer. */
export async function hydrateProjectFilesFromCloud(
  buildId: string,
  userId: string,
): Promise<boolean> {
  const cloud = await fetchCloudFiles(buildId, userId)
  if (!cloud.length) return false

  const local = localFiles.listFiles(buildId)
  if (local.length === 0) {
    localFiles.bulkWriteFiles(buildId, cloud, 'exist')
    return true
  }

  const localPaths = new Map(local.map((f) => [f.path, f.updatedAt ?? '']))
  let changed = false
  for (const cf of cloud) {
    const localUpdated = localPaths.get(cf.path)
    if (!localUpdated) {
      localFiles.writeFile(buildId, cf.path, cf.content, 'exist')
      changed = true
      continue
    }
    if (cf.updatedAt && cf.updatedAt > localUpdated) {
      localFiles.writeFile(buildId, cf.path, cf.content, 'exist')
      changed = true
    }
  }
  return changed
}

export async function syncProjectFilesToCloud(
  buildId: string,
  userId: string,
  reason?: string,
  command?: string,
  versionId?: string,
): Promise<boolean> {
  const files = localFiles.listFiles(buildId).map((f) => ({
    path: f.path,
    content: f.content,
    language: f.language,
  }))
  if (!files.length) return false
  const pushed = await pushCloudFiles(buildId, userId, files)
  if (!pushed) return false

  const verified = await fetchCloudFiles(buildId, userId)
  if (verified.length === 0) return false

  if (reason) {
    await saveCloudSnapshot(buildId, userId, {
      versionId,
      reason,
      command: command ?? '',
      files: files.map((f) => ({ path: f.path, content: f.content })),
    })
  }
  return true
}

export async function restoreCloudSnapshotToLocal(
  buildId: string,
  userId: string,
  versionId: string,
): Promise<boolean> {
  if (!(await isCloudEnabled())) return false
  const res = await fetch(apiUrl(`/api/studio/files/${buildId}/snapshots/${versionId}`), {
    headers: headers(userId),
  })
  if (!res.ok) return false
  const data = (await res.json()) as { files?: { path: string; content: string }[] }
  if (!data.files?.length) return false
  localFiles.bulkWriteFiles(buildId, data.files, 'exist')
  return true
}

export function resetCloudCache(): void {
  cloudEnabled = null
}
