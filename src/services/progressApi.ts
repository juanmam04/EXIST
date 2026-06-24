import type { ProgressTone } from '../lib/progress-writer/constants'
import type { ProgressUpdateRecord } from '../lib/progress-writer/types'
import { apiUrl } from '../lib/api'

function headers(userId: string) {
  return {
    'Content-Type': 'application/json',
    'X-User-Id': userId,
  }
}

export interface GenerateProgressParams {
  raw_input: string
  tone: ProgressTone
  voice_preference?: string
  regenerate?: boolean
  variation?: number
}

export async function fetchProgressUpdates(
  userId: string,
  buildId: string,
): Promise<ProgressUpdateRecord[]> {
  const res = await fetch(apiUrl(`/api/builds/${buildId}/progress`), {
    headers: headers(userId),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error ?? 'Failed to load progress updates')
  }
  const data = await res.json()
  return Array.isArray(data.updates) ? data.updates : []
}

export async function generateProgressUpdate(
  userId: string,
  buildId: string,
  params: GenerateProgressParams,
): Promise<ProgressUpdateRecord> {
  const res = await fetch(apiUrl(`/api/builds/${buildId}/progress/generate`), {
    method: 'POST',
    headers: headers(userId),
    body: JSON.stringify(params),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.error ?? 'Generation failed. Your input is safe. Try again.')
  }
  return data as ProgressUpdateRecord
}

export async function deleteProgressUpdateApi(
  userId: string,
  buildId: string,
  progressUpdateId: string,
): Promise<void> {
  const res = await fetch(apiUrl(`/api/builds/${buildId}/progress/${progressUpdateId}`), {
    method: 'DELETE',
    headers: headers(userId),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error ?? 'Failed to delete progress update')
  }
}
