import { apiUrl } from '../../lib/api'
import { isLocalDev } from '../../lib/appUrl'
import type { BuildContext } from '../buildStudio/types'
import { collectPreviewFiles, ensurePreviewScaffold } from './previewScaffold'

export interface LivePreviewSyncResult {
  ok: boolean
  url: string
  port: number
  ready: boolean
  restarted: boolean
  error?: string
}

export function isLivePreviewAvailable(): boolean {
  return isLocalDev()
}

export async function syncLivePreview(
  buildId: string,
  ctx: BuildContext,
): Promise<LivePreviewSyncResult> {
  if (!isLivePreviewAvailable()) {
    return {
      ok: false,
      url: '',
      port: 0,
      ready: false,
      restarted: false,
      error: 'Live preview only runs in local development',
    }
  }

  ensurePreviewScaffold(buildId, ctx)
  const files = collectPreviewFiles(buildId)

  const res = await fetch(apiUrl(`/api/preview/${encodeURIComponent(buildId)}/sync`), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ files }),
  })

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string }
    return {
      ok: false,
      url: '',
      port: 0,
      ready: false,
      restarted: false,
      error: body.error ?? `Preview sync failed (${res.status})`,
    }
  }

  return (await res.json()) as LivePreviewSyncResult
}

export async function getLivePreviewStatus(buildId: string): Promise<LivePreviewSyncResult | null> {
  if (!isLivePreviewAvailable()) return null

  const res = await fetch(apiUrl(`/api/preview/${encodeURIComponent(buildId)}`))
  if (!res.ok) return null

  const data = (await res.json()) as { url: string; port: number; ready: boolean }
  return { ok: true, restarted: false, ...data }
}
