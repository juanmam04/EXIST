import { apiUrl } from '../../lib/api'
import { isSupabaseConfigured } from '../../lib/supabase'
import { checkApiDb } from '../buildsApi'
import * as localFiles from './projectFileService'

let cloudEnabled: boolean | null = null

async function isCloudEnabled(): Promise<boolean> {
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
): Promise<{ path: string; content: string; language?: string }[]> {
  if (!(await isCloudEnabled())) return []
  const res = await fetch(apiUrl(`/api/studio/files/${buildId}`), { headers: headers(userId) })
  if (!res.ok) return []
  const data = (await res.json()) as { files?: { path: string; content: string; language?: string }[] }
  return data.files ?? []
}

export async function pushCloudFiles(
  buildId: string,
  userId: string,
  files: { path: string; content: string }[],
): Promise<void> {
  if (!(await isCloudEnabled()) || !files.length) return
  await fetch(apiUrl(`/api/studio/files/${buildId}`), {
    method: 'PUT',
    headers: headers(userId),
    body: JSON.stringify({ files }),
  })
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

  const localPaths = new Set(local.map((f) => f.path))
  const missing = cloud.filter((f) => !localPaths.has(f.path))
  if (missing.length) {
    localFiles.bulkWriteFiles(buildId, missing, 'exist')
    return true
  }
  return false
}

export async function syncProjectFilesToCloud(
  buildId: string,
  userId: string,
  reason?: string,
  command?: string,
  versionId?: string,
): Promise<void> {
  const files = localFiles.listFiles(buildId).map((f) => ({
    path: f.path,
    content: f.content,
    language: f.language,
  }))
  if (!files.length) return
  await pushCloudFiles(buildId, userId, files)
  if (reason) {
    await saveCloudSnapshot(buildId, userId, {
      versionId,
      reason,
      command: command ?? '',
      files: files.map((f) => ({ path: f.path, content: f.content })),
    })
  }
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
