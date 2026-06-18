import type { BuildContext } from '../buildStudio/types'
import { checkPreviewBackend, isPreviewHostCapable, previewApiFetch } from './previewApi'
import { collectPreviewFiles, ensurePreviewScaffold } from './previewScaffold'

export interface LivePreviewSyncResult {
  ok: boolean
  url: string
  port: number
  ready: boolean
  restarted: boolean
  error?: string
  errorCode?: 'remote_host' | 'server_offline' | 'no_preview_support' | 'sync_failed'
}

export function isLivePreviewAvailable(): boolean {
  return isPreviewHostCapable()
}

export async function checkLivePreviewServer(): Promise<{
  ready: boolean
  errorCode?: LivePreviewSyncResult['errorCode']
}> {
  if (!isPreviewHostCapable()) {
    return { ready: false, errorCode: 'remote_host' }
  }
  const health = await checkPreviewBackend()
  if (!health.ok) {
    return { ready: false, errorCode: health.error ?? 'server_offline' }
  }
  return { ready: true }
}

export async function syncLivePreview(
  buildId: string,
  ctx: BuildContext,
): Promise<LivePreviewSyncResult> {
  if (!isPreviewHostCapable()) {
    return {
      ok: false,
      url: '',
      port: 0,
      ready: false,
      restarted: false,
      errorCode: 'remote_host',
      error: 'remote_host',
    }
  }

  const health = await checkPreviewBackend()
  if (!health.ok) {
    return {
      ok: false,
      url: '',
      port: 0,
      ready: false,
      restarted: false,
      errorCode: health.error ?? 'server_offline',
      error: health.error ?? 'server_offline',
    }
  }

  ensurePreviewScaffold(buildId, ctx)
  const files = collectPreviewFiles(buildId)

  if (!files.length) {
    return {
      ok: false,
      url: '',
      port: 0,
      ready: false,
      restarted: false,
      errorCode: 'sync_failed',
      error: 'no_files',
    }
  }

  try {
    const res = await previewApiFetch(`/api/preview/${encodeURIComponent(buildId)}/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ files }),
    })

    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string; hint?: string }
      return {
        ok: false,
        url: '',
        port: 0,
        ready: false,
        restarted: false,
        errorCode: 'sync_failed',
        error: body.error ?? `http_${res.status}`,
      }
    }

    return (await res.json()) as LivePreviewSyncResult
  } catch (e) {
    const message = e instanceof Error ? e.message : 'sync_failed'
    return {
      ok: false,
      url: '',
      port: 0,
      ready: false,
      restarted: false,
      errorCode: 'server_offline',
      error: message,
    }
  }
}

export async function getLivePreviewStatus(buildId: string): Promise<LivePreviewSyncResult | null> {
  if (!isPreviewHostCapable()) return null

  try {
    const res = await previewApiFetch(`/api/preview/${encodeURIComponent(buildId)}`)
    if (!res.ok) return null
    const data = (await res.json()) as { url: string; port: number; ready: boolean }
    return { ok: true, restarted: false, ...data }
  } catch {
    return null
  }
}
