import { getApiBase, isLocalDev } from './appUrl'

export function apiUrl(path: string): string {
  const base = getApiBase()
  const normalized = path.startsWith('/') ? path : `/${path}`
  return `${base}${normalized}`
}

export function apiNetworkErrorMessage(): string {
  if (!isLocalDev()) {
    return 'No pudimos conectar con EXIST. Revisá tu conexión e intentá de nuevo.'
  }
  return 'No se pudo conectar con la API. Corré npm run dev y abrí http://localhost:5173'
}

export function apiBadResponseMessage(): string {
  if (!isLocalDev()) {
    return 'Algo falló del lado nuestro. Intentá de nuevo en un momento.'
  }
  return 'API no disponible. Corré npm run dev y usá http://localhost:5173'
}
