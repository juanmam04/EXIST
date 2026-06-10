const LOCALHOST_RE = /localhost|127\.0\.0\.1/

function stripTrailingSlash(url: string): string {
  return url.replace(/\/$/, '')
}

/** Canonical public app URL — set VITE_APP_URL in production (e.g. https://exist-theta.vercel.app) */
export function getAppOrigin(): string {
  const configured = import.meta.env.VITE_APP_URL as string | undefined
  if (configured && !LOCALHOST_RE.test(configured)) {
    return stripTrailingSlash(configured)
  }
  if (typeof window !== 'undefined') {
    return window.location.origin
  }
  return ''
}

/** True when running Vite dev server */
export function isLocalDev(): boolean {
  return import.meta.env.DEV
}

/** API base URL — empty = same origin (Vercel /api routes or dev proxy) */
export function getApiBase(): string {
  const raw = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? ''

  if (import.meta.env.PROD) {
    if (!raw || LOCALHOST_RE.test(raw)) return ''
    return raw
  }

  // Local dev: relative /api hits Vite proxy unless VITE_API_URL overrides
  if (!raw || LOCALHOST_RE.test(raw)) return ''
  return raw
}
