/** Empty in dev (Vite proxy) and same-origin prod. Set VITE_API_URL if UI and API are split. */
export function apiUrl(path: string): string {
  const base = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? ''
  const normalized = path.startsWith('/') ? path : `/${path}`
  return `${base}${normalized}`
}

export function apiNetworkErrorMessage(): string {
  if (import.meta.env.DEV) {
    return 'Could not reach the API. Run npm run dev (frontend + API) and open http://localhost:5173'
  }
  if (import.meta.env.VITE_API_URL) {
    return 'Could not reach the API. Check that VITE_API_URL points to your running server.'
  }
  return 'Could not reach the API. Deploy with npm run build && npm start so the same server serves the app and /api.'
}

export function apiBadResponseMessage(): string {
  if (import.meta.env.DEV) {
    return 'API unavailable. Run npm run dev and use http://localhost:5173 (not an old port).'
  }
  return 'The server returned an invalid response. Try again in a moment.'
}
