import { detectInputLanguage, type InputLanguage } from './detectLanguage'
import type { ThinkMessage } from '../types/think'

/** Locale del navegador, ej. es-AR, en-US, pt-BR */
export function getBrowserLocale(): string {
  if (typeof navigator === 'undefined') return 'es'
  return navigator.language || 'es'
}

export function browserDefaultLanguage(): InputLanguage {
  const locale = getBrowserLocale().toLowerCase()
  if (locale.startsWith('es')) return 'es'
  return 'en'
}

/** ISO 639-1 para Whisper — undefined = auto-detect */
export function whisperLanguageHint(
  input: string,
  history: ThinkMessage[] = [],
): string | undefined {
  const lang = resolveChatLanguage(input, history)
  const locale = getBrowserLocale().toLowerCase()

  if (lang === 'es' || locale.startsWith('es')) return 'es'
  if (lang === 'en' || locale.startsWith('en')) return 'en'
  if (locale.startsWith('pt')) return 'pt'
  if (locale.startsWith('fr')) return 'fr'
  if (locale.startsWith('de')) return 'de'
  if (locale.startsWith('it')) return 'it'

  return undefined
}

/** BCP 47 para Web Speech API */
export function resolveSpeechLanguageTag(
  input: string,
  history: ThinkMessage[] = [],
): string {
  const locale = getBrowserLocale()
  const lower = locale.toLowerCase()

  const recentUserText = [
    input.trim(),
    ...[...history].reverse().filter((m) => m.role === 'user').map((m) => m.content.trim()),
  ].find(Boolean)

  if (recentUserText) {
    const detected = detectInputLanguage(recentUserText)
    if (detected === 'es') {
      return lower.startsWith('es') ? locale : 'es-ES'
    }
    if (detected === 'en') {
      return lower.startsWith('en') ? locale : 'en-US'
    }
  }

  if (lower.startsWith('es') || lower.startsWith('en') || lower.startsWith('pt')) {
    return locale
  }

  return browserDefaultLanguage() === 'es' ? 'es-ES' : 'en-US'
}

export function resolveChatLanguageFromText(text: string): InputLanguage {
  return detectInputLanguage(text)
}

/** Idioma del chat: input actual → historial → navegador */
export function resolveChatLanguage(
  input: string,
  history: ThinkMessage[] = [],
): InputLanguage {
  const trimmed = input.trim()
  if (trimmed) return detectInputLanguage(trimmed)

  for (let i = history.length - 1; i >= 0; i--) {
    const msg = history[i]
    if (msg.role === 'user' && msg.content.trim()) {
      return detectInputLanguage(msg.content)
    }
  }

  for (let i = history.length - 1; i >= 0; i--) {
    const msg = history[i]
    if (msg.role === 'exist' && msg.content.trim()) {
      return detectInputLanguage(msg.content)
    }
  }

  return browserDefaultLanguage()
}
