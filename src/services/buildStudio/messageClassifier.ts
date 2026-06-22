import type { StudioIntent, StudioMessage } from '../../types/studio'
import { detectInputLanguage, type InputLanguage } from '../../lib/detectLanguage'
import { normalizeStudioIntent, type NormalizedIntent } from './intentNormalizer'

export type MessageCategory =
  | 'build_command'
  | 'small_ui_change'
  | 'feature_request'
  | 'infrastructure_request'
  | 'launch_question'
  | 'email_or_contact'
  | 'url'
  | 'plain_text_note'
  | 'greeting'
  | 'unclear_request'
  | 'unsupported'
  | 'image_reference'
  | 'bug_report'

export type UnclearKind = 'design_feedback' | 'general_improvement' | 'vague_dislike'

export interface ClassifiedMessage {
  category: MessageCategory
  language: InputLanguage
  raw: string
  cleaned: string
  intent?: StudioIntent
  params?: NormalizedIntent['params']
  extractedEmail?: string
  extractedUrl?: string
  unclearKind?: UnclearKind
  isRepeatClarification?: boolean
}

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/
const URL_RE = /https?:\/\/[^\s]+|www\.[^\s]+|[a-zA-Z0-9-]+\.(com|uy|ar|io|app|dev|co)[^\s]*/i

function norm(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
}

/** Strip markdown links: [text](url) → text or url */
export function stripMarkdown(input: string): string {
  return input
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
    .replace(/<([^>]+)>/g, '$1')
    .trim()
}

function extractEmail(text: string): string | undefined {
  const match = text.match(EMAIL_RE)
  return match?.[0]
}

function extractUrl(text: string): string | undefined {
  const match = text.match(URL_RE)
  return match?.[0]
}

function isMostlyEmail(text: string, email: string): boolean {
  const rest = text.replace(email, '').replace(/[\s,;|()[\]<>]/g, '')
  return rest.length <= 3
}

function isMostlyUrl(text: string, url: string): boolean {
  const rest = text.replace(url, '').replace(/[\s,;|()[\]<>]/g, '')
  return rest.length <= 3
}

function isUnclearRequest(c: string): boolean {
  if (
    /\b(mejorame|mejorá|mejora|improve)\b.*\b(pagina|página|page|landing|dise[nñ]o|design)\b/.test(c) ||
    /\b(hacel[ao]|make\s+it)\b.*\b(profesional|professional|premium|polished|serio|lindo)\b/.test(c) ||
    /\bque\s+sea\s+profesional\b/.test(c) ||
    /\b(se\s+ve|looks?)\s+(muy\s+)?(basic[oa]|básic[oa])\b/.test(c) ||
    /\bparece\s+hech[ao]\s+por\s+un\s+ni[nñ]o\b/.test(c) ||
    /\bdale\s+m[aá]s\s+nivel\b/.test(c) ||
    /\bno\s+mejoraste\s+nada\b/.test(c) ||
    /\b(fondo|background)\b.*\b(interactivo|interactive|animado)\b/.test(c) ||
    /\bdale\s+m[aá]s\s+vida\b/.test(c) ||
    /\bagregale?\s+movimiento\b/.test(c) ||
    /\b(sigue|est[aá])\s+igual\b/.test(c) ||
    /\bnada\s+cambi[oó]\b/.test(c)
  ) {
    return false
  }
  if (/\b(mejor|dise[nñ]o|premium|lindo|profesional|moderno|hero|landing|boton|botón|layout|visual|pagina|página|app|aplicacion|aplicación)\b/.test(c)) {
    return false
  }
  if (/\b(app|aplicacion|aplicación)\b/.test(c) && /\b(mierda|asco|horrible|mal|feo|fea|pesimo|pésimo)\b/.test(c)) {
    return false
  }
  return (
    /\bno\s+me\s+gusta\b/.test(c) ||
    /\bno\s+me\s+convence\b/.test(c) ||
    /\best[aá]\s+mal\b/.test(c) && !/\b(arregl|mejor|cambi)\b/.test(c)
  )
}

function detectUnclearKind(c: string): UnclearKind {
  if (/\bno\s+me\s+gusta\b/.test(c) || /\bse\s+ve\b/.test(c) || /\blooks?\s+(bad|terrible)/.test(c)) {
    return 'design_feedback'
  }
  if (/\bmejor\b/.test(c) || /\bbetter\b/.test(c)) {
    return 'general_improvement'
  }
  return 'vague_dislike'
}

function isBugReport(c: string): boolean {
  return (
    /\barregl[ao]?\b.*\berror\b/.test(c) ||
    /\bfix\b.*\berror\b/.test(c) ||
    /\bfix\s+current\s+error\b/.test(c) ||
    /\b(error|bug|roto|broken)\b/.test(c) && /\b(arregl|fix|solucion|resolve)\b/.test(c)
  )
}

function isImageReference(c: string): boolean {
  return (
    /\.(png|jpg|jpeg|gif|webp|svg)\b/i.test(c) ||
    /\b(imagen|image|screenshot|captura)\b/.test(c)
  )
}

function isGreeting(c: string): boolean {
  if (/\b(haceme|hacé|creame|creá|genera|generá|agrega|agregá|cambia|cambiá|construi|armame|build|make|create|add)\b/.test(c)) {
    return false
  }
  const trimmed = c.replace(/[!?.¡¿]+/g, '').trim()
  if (!trimmed) return false
  const words = trimmed.split(/\s+/).filter(Boolean)
  if (words.length > 3) return false
  return /^(hola|hey|hi|hello|buenas|saludos|buen\s*d[ií]a|buenos\s*d[ií]as|buenas\s*tardes|buenas\s*noches|qu[eé]\s*tal|hola\s+qu[eé]\s*tal|howdy)$/.test(
    trimmed.replace(/\s+/g, ' '),
  )
}

function isPlainNote(c: string): boolean {
  if (isGreeting(c)) return false
  if (
    /\barreglalo\b|\barreglala\b|\bfix\s+it\b|\bno\s+anda\b/.test(c) ||
    /\bvolv[eé]\s+(al\s+)?anterior\b/.test(c)
  ) {
    return false
  }
  const words = c.split(/\s+/).filter(Boolean)
  return words.length <= 2 && !/\b(add|agrega|genera|hace|cambia|build|make|haceme|creame|construi|armame)\b/.test(c)
}

function intentToCategory(intent: StudioIntent): MessageCategory {
  switch (intent) {
    case 'generate_mvp':
    case 'generate_phase_two':
      return 'build_command'
    case 'change_primary_button_color':
    case 'change_accent_color':
    case 'change_background_color':
    case 'improve_screen_design':
    case 'improve_design':
    case 'improve_current_page_professionally':
      return 'small_ui_change'
    case 'add_mercado_pago':
    case 'add_stripe':
    case 'add_payments':
    case 'add_database':
      return 'infrastructure_request'
    case 'blocking_launch':
    case 'prepare_launch':
      return 'launch_question'
    case 'fix_error':
      return 'bug_report'
    default:
      return 'feature_request'
  }
}

function wasRecentClarificationOrUnsupported(messages: StudioMessage[]): boolean {
  const lastExist = [...messages].reverse().find((m) => m.role === 'exist')
  if (!lastExist) return false
  return (
    lastExist.outcome === 'clarification' ||
    lastExist.outcome === 'unsupported' ||
    lastExist.outcome === 'data_detected'
  )
}

export function classifyMessage(raw: string, recentMessages: StudioMessage[] = []): ClassifiedMessage {
  const cleaned = stripMarkdown(raw)
  const language = detectInputLanguage(raw)
  const c = norm(cleaned)
  const isRepeatClarification = wasRecentClarificationOrUnsupported(recentMessages)

  if (!c) {
    return { category: 'unsupported', language, raw, cleaned, isRepeatClarification }
  }

  if (/\b(ignorar|ignore)\b/.test(c)) {
    return { category: 'plain_text_note', language, raw, cleaned, isRepeatClarification }
  }

  const email = extractEmail(cleaned)
  if (email && isMostlyEmail(cleaned, email)) {
    return { category: 'email_or_contact', language, raw, cleaned, extractedEmail: email, isRepeatClarification }
  }

  const url = extractUrl(cleaned)
  if (url && isMostlyUrl(cleaned, url) && !email) {
    return { category: 'url', language, raw, cleaned, extractedUrl: url, isRepeatClarification }
  }

  if (isImageReference(c)) {
    return { category: 'image_reference', language, raw, cleaned, isRepeatClarification }
  }

  if (isGreeting(c)) {
    return { category: 'greeting', language, raw, cleaned, isRepeatClarification }
  }

  if (isUnclearRequest(c)) {
    return {
      category: 'unclear_request',
      language,
      raw,
      cleaned,
      unclearKind: detectUnclearKind(c),
      isRepeatClarification,
    }
  }

  const normalized = normalizeStudioIntent(raw)

  if (normalized.intent === 'blocking_launch' || normalized.intent === 'prepare_launch') {
    return {
      category: 'launch_question',
      language: normalized.language,
      raw,
      cleaned,
      intent: normalized.intent,
      params: normalized.params,
      isRepeatClarification,
    }
  }

  if (normalized.intent === 'fix_error' || isBugReport(c)) {
    return {
      category: 'bug_report',
      language: normalized.language,
      raw,
      cleaned,
      intent: 'fix_error',
      params: normalized.params,
      isRepeatClarification,
    }
  }

  if (normalized.intent !== 'unknown') {
    return {
      category: intentToCategory(normalized.intent),
      language: normalized.language,
      raw,
      cleaned,
      intent: normalized.intent,
      params: normalized.params,
      isRepeatClarification,
    }
  }

  if (isPlainNote(c)) {
    return { category: 'plain_text_note', language, raw, cleaned, isRepeatClarification }
  }

  // Natural-language build requests → Studio AI agent when not matched locally.
  return {
    category: 'build_command',
    language,
    raw,
    cleaned,
    intent: 'unknown',
    isRepeatClarification,
  }
}
