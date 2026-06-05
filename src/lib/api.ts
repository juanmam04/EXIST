/** User-facing API errors — never expose localhost/npm hints in production. */
export function apiUrl(path: string): string {
  const base = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? ''
  const normalized = path.startsWith('/') ? path : `/${path}`
  return `${base}${normalized}`
}

export function apiNetworkErrorMessage(): string {
  if (import.meta.env.PROD) {
    return 'Could not reach EXIST. Check your connection and try again.'
  }
  return 'Could not reach the API. Run npm run dev (frontend + API) and open http://localhost:5173'
}

export function apiBadResponseMessage(): string {
  if (import.meta.env.PROD) {
    return 'Something went wrong on our side. Please try again in a moment.'
  }
  return 'API unavailable. Run npm run dev and use http://localhost:5173 (not an old port).'
}
