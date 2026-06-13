import { getApiBase, isLocalDev } from './appUrl'
import i18n from '../i18n/index'

export function apiUrl(path: string): string {
  const base = getApiBase()
  const normalized = path.startsWith('/') ? path : `/${path}`
  return `${base}${normalized}`
}

export function apiNetworkErrorMessage(): string {
  if (!isLocalDev()) {
    return i18n.t('errors.network')
  }
  return i18n.t('errors.networkLocal')
}

export function apiBadResponseMessage(): string {
  if (!isLocalDev()) {
    return i18n.t('errors.badResponse')
  }
  return i18n.t('errors.badResponseLocal')
}
