import type { StudioIntent } from '../../types/studio'
import { detectInputLanguage, type InputLanguage } from '../../lib/detectLanguage'

export type { StudioIntent }

export interface NormalizedIntent {
  intent: StudioIntent
  language: InputLanguage
  raw: string
  params?: {
    accentColor?: string
    backgroundColor?: string
    screen?: string
    email?: string
    url?: string
  }
}

function norm(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
}

function isIgnoreCommand(c: string): boolean {
  return /\b(ignorar|ignore)\b/.test(c) && /\b(email|enlace|link|url)\b/.test(c)
}

function isEmailActionCommand(c: string): boolean {
  return /\b(agrega|agregá|agregar|add|usa|usá|use)\b.*@/.test(c)
}

/**
 * Lightweight helpers for read-only thread utilities and structural email detection.
 * All natural-language build commands return `unknown` — the Studio AI agent interprets them.
 */
export function normalizeStudioIntent(command: string): NormalizedIntent {
  const raw = command.trim()
  const language = detectInputLanguage(raw)
  const c = norm(raw)

  if (!c) {
    return { intent: 'unknown', language, raw }
  }

  if (isIgnoreCommand(c)) {
    return { intent: 'unknown', language, raw }
  }

  if (
    /\bqu[eé]\s+cambiaste\b/.test(c) ||
    /\bqu[eé]\s+cambios?\s+hiciste\b/.test(c) ||
    /\bwhat\s+did\s+you\s+change\b/.test(c) ||
    /\bwhat\s+changed\b/.test(c) ||
    /\bresum[ií]\s+(el\s+)?ultimo\s+cambio\b/.test(c) ||
    /\búltimo\s+cambio\b/.test(c)
  ) {
    return { intent: 'summarize_changes', language, raw }
  }

  if (
    /\bwhat'?s?\s+blocking\s+launch\b/.test(c) ||
    /\bblocking\s+launch\b/.test(c) ||
    /\blaunch\s+blockers?\b/.test(c) ||
    /\b(qu[eé]|que)\s+falta\s+para\s+lanzar\b/.test(c) ||
    /\bfalta\s+para\s+lanzar\b/.test(c) ||
    /\bqu[eé]\s+impide\s+lanzar\b/.test(c)
  ) {
    return { intent: 'blocking_launch', language, raw }
  }

  const emailMatch = raw.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/)
  if (emailMatch && isEmailActionCommand(c)) {
    const email = emailMatch[0]
    if (/\b(waitlist|lista\s+de\s+espera)\b/.test(c)) {
      return { intent: 'seed_waitlist_email', language, raw, params: { email } }
    }
    if (/\b(admin|administrador)\b/.test(c)) {
      return { intent: 'set_admin_email', language, raw, params: { email } }
    }
    if (/\b(prueba|test|usuario)\b/.test(c)) {
      return { intent: 'seed_test_user_email', language, raw, params: { email } }
    }
    return { intent: 'seed_waitlist_email', language, raw, params: { email } }
  }

  return { intent: 'unknown', language, raw }
}

export function unsupportedIntentMessage(language: InputLanguage): string {
  if (language === 'es') {
    return 'No pude completar ese pedido con la IA. Probá de nuevo o contame con más detalle qué querés cambiar.'
  }
  return "I couldn't complete that request with AI. Try again or tell me in more detail what you want to change."
}

export function noMutationMessage(language: InputLanguage): string {
  if (language === 'es') {
    return 'La IA no aplicó cambios en archivos. Describí qué pantalla o funcionalidad querés y lo intento de nuevo.'
  }
  return 'AI did not apply file changes. Describe which screen or feature you want and I will try again.'
}
