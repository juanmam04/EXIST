import { getApiBase } from '../../lib/appUrl'
import { previewFilesToRecord, type PreviewBundleFiles } from './previewBundle'

export interface CloudBundleResult {
  ok: boolean
  html?: string
  error?: string
}

const BUNDLE_TIMEOUT_MS = 120_000

function bundleUrl(): string {
  const base = getApiBase()
  return base ? `${base}/api/preview/bundle` : '/api/preview/bundle'
}

/** Bundle preview on the server (esbuild + real node_modules). Works in production on Vercel. */
export async function bundleCloudPreview(
  files: PreviewBundleFiles,
  title: string,
): Promise<CloudBundleResult> {
  try {
    const res = await fetch(bundleUrl(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        files: previewFilesToRecord(files),
        title,
      }),
      signal: AbortSignal.timeout(BUNDLE_TIMEOUT_MS),
    })

    const body = (await res.json().catch(() => ({}))) as {
      ok?: boolean
      html?: string
      error?: string
    }

    if (!res.ok) {
      return { ok: false, error: body.error ?? `HTTP ${res.status}` }
    }

    if (!body.html) {
      return { ok: false, error: 'empty_bundle' }
    }

    return { ok: true, html: body.html }
  } catch (e) {
    const message = e instanceof Error ? e.message : 'bundle_failed'
    return { ok: false, error: message }
  }
}
