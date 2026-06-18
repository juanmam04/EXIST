import { getApiBase } from '../../lib/appUrl'

const LOCAL_API = (import.meta.env.VITE_PREVIEW_SERVER_URL as string | undefined)?.replace(/\/$/, '')
  || 'http://localhost:3001'

export interface PreviewHealth {
  ok: boolean
  preview?: boolean
  source?: string
  error?: 'remote_host' | 'server_offline' | 'no_preview_support'
}

function previewApiBases(): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  const add = (base: string) => {
    if (seen.has(base)) return
    seen.add(base)
    out.push(base)
  }
  add(LOCAL_API)
  add('http://127.0.0.1:3001')
  add('')
  const configured = getApiBase()
  if (configured) add(configured)
  return out
}

export function isPreviewHostCapable(): boolean {
  if (typeof window === 'undefined') return false
  const host = window.location.hostname
  return host === 'localhost' || host === '127.0.0.1'
}

export async function checkPreviewBackend(): Promise<PreviewHealth> {
  if (!isPreviewHostCapable()) {
    return { ok: false, error: 'remote_host' }
  }

  for (const base of previewApiBases()) {
    const url = base ? `${base}/api/health` : '/api/health'
    try {
      const res = await fetch(url, { method: 'GET', signal: AbortSignal.timeout(5000) })
      if (!res.ok) continue
      const data = (await res.json()) as { ok?: boolean; preview?: boolean }
      if (data.ok) {
        if (data.preview !== true) {
          return { ok: false, error: 'no_preview_support', source: base || 'proxy' }
        }
        return { ok: true, preview: true, source: base || 'proxy' }
      }
    } catch {
      /* try next base */
    }
  }

  return { ok: false, error: 'server_offline' }
}

export async function previewApiFetch(path: string, init?: RequestInit): Promise<Response> {
  const errors: unknown[] = []

  for (const base of previewApiBases()) {
    const url = base ? `${base}${path}` : path
    try {
      const res = await fetch(url, init)
      if (res.status === 404) {
        errors.push(new Error(`404 ${url}`))
        continue
      }
      return res
    } catch (e) {
      errors.push(e)
    }
  }

  const last = errors[errors.length - 1]
  throw last instanceof Error ? last : new Error('Preview API unreachable')
}
