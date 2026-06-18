const STORAGE_KEY = 'exist_preview_api_port'
const DEFAULT_PORT = Number(import.meta.env.VITE_PREVIEW_SERVER_PORT) || 3001

function envBaseUrl(): string | null {
  const raw = (import.meta.env.VITE_PREVIEW_SERVER_URL as string | undefined)?.trim()
  if (!raw) return null
  return raw.replace(/\/$/, '')
}

export function getDefaultPreviewApiPort(): number {
  const fromEnv = envBaseUrl()
  if (fromEnv) {
    try {
      const port = new URL(fromEnv).port
      if (port) return Number(port)
    } catch {
      /* ignore */
    }
  }
  return DEFAULT_PORT
}

export function getPreviewApiPort(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return getDefaultPreviewApiPort()
    const port = Number(raw)
    if (Number.isInteger(port) && port >= 1 && port <= 65535) return port
  } catch {
    /* ignore */
  }
  return getDefaultPreviewApiPort()
}

export function setPreviewApiPort(port: number): void {
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new RangeError('Invalid port')
  }
  localStorage.setItem(STORAGE_KEY, String(port))
  window.dispatchEvent(new CustomEvent('exist-preview-port-changed', { detail: { port } }))
}

export function resetPreviewApiPort(): void {
  localStorage.removeItem(STORAGE_KEY)
  window.dispatchEvent(new CustomEvent('exist-preview-port-changed', { detail: { port: getDefaultPreviewApiPort() } }))
}

export function getPreviewApiBase(): string {
  const env = envBaseUrl()
  if (env && !localStorage.getItem(STORAGE_KEY)) return env
  return `http://localhost:${getPreviewApiPort()}`
}

export function getPreviewApiBaseAlt(): string {
  const port = getPreviewApiPort()
  return `http://127.0.0.1:${port}`
}

export function parsePortInput(value: string): number | null {
  const trimmed = value.trim()
  if (!/^\d{1,5}$/.test(trimmed)) return null
  const port = Number(trimmed)
  if (!Number.isInteger(port) || port < 1 || port > 65535) return null
  return port
}
