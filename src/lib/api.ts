import { getApiBase } from './appUrl'
import { isLocalhost } from './isLocalhost'
import i18n from '../i18n/index'

export function apiUrl(path: string): string {
  const base = getApiBase()
  const normalized = path.startsWith('/') ? path : `/${path}`
  if (!base && typeof window !== 'undefined') {
    return new URL(normalized, window.location.origin).href
  }
  return `${base}${normalized}`
}

export function apiNetworkErrorMessage(): string {
  if (isLocalhost()) {
    return i18n.t('errors.networkLocal')
  }
  return i18n.t('errors.networkProduction')
}

export function apiBadResponseMessage(): string {
  if (isLocalhost()) {
    return i18n.t('errors.badResponseLocal')
  }
  return i18n.t('errors.badResponse')
}

export function apiStudioAgentErrorMessage(status?: number): string {
  if (status === 413) {
    return i18n.t('errors.agentPayloadTooLarge')
  }
  if (status === 504 || status === 502) {
    return i18n.t('errors.agentTimeout')
  }
  if (status && status >= 500) {
    return i18n.t('errors.agentServer')
  }
  return apiBadResponseMessage()
}
