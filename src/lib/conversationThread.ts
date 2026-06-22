import type { StudioMessage, StudioVersion } from '../types/studio'
import { normalizeStudioIntent } from '../services/buildStudio/intentNormalizer'

export type ConversationThreadKind =
  | 'none'
  | 'summarize_last'
  | 'challenge_last_apply'
  | 'refine_last_command'

export interface ConversationThreadResolution {
  kind: ConversationThreadKind
  /** Expanded command when kind is refine_last_command */
  command?: string
  ack?: string
}

function norm(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
}

function isSummarizeRequest(c: string): boolean {
  return normalizeStudioIntent(c).intent === 'summarize_changes'
}

function isChallengeLastApply(c: string): boolean {
  return (
    /\bno\s+(cambiaste|cambio|cambió|hiciste|aplicaste|tocaste|modificaste|mejoraste)\s+nada\b/.test(c) ||
    /\bno\s+(veo|noto|notas?)\s+(los\s+)?cambios?\b/.test(c) ||
    /\bno\s+pas[oó]\s+nada\b/.test(c) ||
    /\bno\s+se\s+nota\b/.test(c) ||
    /\bno\s+noto\s+(la\s+)?diferencia\b/.test(c) ||
    /\b(sigue|est[aá])\s+igual\b/.test(c) ||
    /\bnada\s+cambi[oó]\b/.test(c) ||
    /\bno\s+mejoraste\s+nada\b/.test(c) ||
    /\bdidn'?t\s+change\s+anything\b/.test(c) ||
    /\b(you\s+)?didn'?t\s+(change|do|apply|modify)\s+anything\b/.test(c) ||
    /\bnothing\s+(changed|happened)\b/.test(c) ||
    /\bstill\s+(the\s+)?same\b/.test(c) ||
    /\bno\s+changes?\s+(visible|shown)\b/.test(c)
  )
}

const CORRECTION_RE =
  /\b(no\s+)?(el\s+)?bot[oó]n\s+no\b|\b(la\s+)?secci[oó]n\s+de\s+abajo\b|\bme\s+refiero\s+a\b|\bno\s+eso\b|\bel\s+de\s+abajo\b|\bhablo\s+de\b/i

const REFINE_RE =
  /\b(m[aá]s\s+)?(premium|profesional|moderno|clean|lindo|notorio|fuerte|mejor)\b/i

function lastMeaningfulTurn(messages: StudioMessage[]): {
  lastUser?: StudioMessage
  lastExist?: StudioMessage
} {
  const lastExist = [...messages].reverse().find(
    (m) =>
      m.role === 'exist' &&
      (m.outcome === 'applied' ||
        m.outcome === 'failed_to_apply' ||
        m.outcome === 'proposed' ||
        m.status === 'completed'),
  )
  const lastUser = [...messages].reverse().find((m) => m.role === 'user')
  return { lastUser, lastExist }
}

function hasRecentBuildContext(messages: StudioMessage[]): boolean {
  return messages.slice(-10).some(
    (m) =>
      m.role === 'exist' &&
      (m.outcome === 'applied' || m.outcome === 'failed_to_apply' || m.outcome === 'proposed'),
  )
}

/** Short confirmations that should apply a pending plan (e.g. "dale hacelo", "sí aplicá"). */
export function isConfirmApplyCommand(text: string): boolean {
  const c = norm(text)
  const words = c.split(/\s+/).filter(Boolean)
  if (!words.length || words.length > 5) return false
  return (
    /^(dale(\s+(hacelo|hazlo|aplic[aá]|aplica))?|hacelo|hazlo|aplic[aá]|aplica|confirmo|confirmar|de acuerdo|perfecto|listo)$/.test(
      c,
    ) ||
    /^(ok|okay|yes|yep|do it|go ahead|apply)$/.test(c) ||
    /^(s[ií]|si)(\s+(hacelo|hazlo|aplic[aá]|aplica|dale))?$/.test(c)
  )
}

export function findLastUserCommand(messages: StudioMessage[]): string | undefined {
  const userMsgs = [...messages].reverse().filter((m) => m.role === 'user')
  for (const m of userMsgs) {
    const cmd = (m.command ?? m.content).trim()
    if (!cmd) continue
    if (isSummarizeRequest(cmd) || isChallengeLastApply(norm(cmd))) continue
    if (normalizeStudioIntent(cmd).intent === 'unknown' && cmd.split(/\s+/).length <= 2) continue
    return cmd
  }
  return undefined
}

function buildRefineCommand(lastCommand: string, current: string, lang: 'es' | 'en'): string {
  const c = norm(current)
  if (CORRECTION_RE.test(c)) {
    if (/\bsecci[oó]n\s+de\s+abajo\b|\bel\s+de\s+abajo\b/.test(c)) {
      return lang === 'es' ? 'mejorá la sección de abajo de la página' : 'improve the bottom section of the page'
    }
    if (/\bbot[oó]n\s+no\b/.test(c)) {
      return lang === 'es' ? 'mejorá la sección de abajo, no el botón' : 'improve the bottom section, not the button'
    }
  }
  if (REFINE_RE.test(c)) {
    if (/\bpremium\b/.test(c)) {
      return lang === 'es' ? 'más premium' : 'more premium'
    }
    if (/\bprofesional\b/.test(c)) {
      return lang === 'es' ? 'mejorá la página para que sea más profesional' : 'make the page more professional'
    }
    if (/\bnotorio\b|\bfuerte\b/.test(c)) {
      return lang === 'es' ? 'hacelo más notorio y premium' : 'make it more obvious and premium'
    }
    return lang === 'es' ? `${lastCommand} — ${current}` : `${lastCommand} — ${current}`
  }
  return lastCommand
}

export function isChallengeLastApplyMessage(message: string): boolean {
  return isChallengeLastApply(norm(message))
}

export function resolveConversationThread(
  message: string,
  messages: StudioMessage[],
): ConversationThreadResolution {
  const trimmed = message.trim()
  if (!trimmed) return { kind: 'none' }

  const c = norm(trimmed)
  const lang = trimmed.match(/[áéíóúñ¿¡]/i) ? 'es' : 'en'
  const { lastExist, lastUser } = lastMeaningfulTurn(messages)

  if (isSummarizeRequest(trimmed)) {
    return { kind: 'summarize_last' }
  }

  if (isChallengeLastApply(c)) {
    const styleHint =
      /\b(login|estilos?|css|html|foto|imagen|sin diseno|sin estilo)\b/.test(c)
    if (styleHint) {
      return { kind: 'none' }
    }
    if (hasRecentBuildContext(messages) || lastExist) {
      return { kind: 'challenge_last_apply' }
    }
    return { kind: 'none' }
  }

  const lastCommand = findLastUserCommand(messages)
  if (!lastCommand || !lastExist) {
    return { kind: 'none' }
  }

  const words = c.split(/\s+/).filter(Boolean)
  const isShortFollowUp = words.length <= 8
  const knownIntent = normalizeStudioIntent(trimmed).intent

  if (isShortFollowUp && knownIntent === 'unknown' && (CORRECTION_RE.test(c) || REFINE_RE.test(c))) {
    const command = buildRefineCommand(lastCommand, trimmed, lang as 'es' | 'en')
    if (command !== lastCommand || CORRECTION_RE.test(c)) {
      const ack =
        lang === 'es'
          ? 'seguimos con el cambio anterior'
          : 'continuing from your previous change'
      return { kind: 'refine_last_command', command, ack }
    }
  }

  if (
    isShortFollowUp &&
    knownIntent === 'unknown' &&
    lastExist.outcome === 'applied' &&
    /\b(eso|esa|ese|ahi|ahí|lo\s+mismo|mismo\s+cambio)\b/.test(c)
  ) {
    return {
      kind: 'refine_last_command',
      command: lastCommand,
      ack: lang === 'es' ? 'te referís al último cambio' : 'you mean the last change',
    }
  }

  if (lastUser && lastExist && isShortFollowUp && knownIntent === 'unknown') {
    const gap = messages.indexOf(lastExist) - messages.indexOf(lastUser)
    if (gap >= 0 && gap <= 2 && REFINE_RE.test(c)) {
      return {
        kind: 'refine_last_command',
        command: buildRefineCommand(lastCommand, trimmed, lang as 'es' | 'en'),
        ack: lang === 'es' ? 'quierés llevarlo más lejos' : 'you want to push it further',
      }
    }
  }

  return { kind: 'none' }
}

export function findLastAppliedMessage(messages: StudioMessage[]): StudioMessage | undefined {
  return [...messages].reverse().find((m) => m.role === 'exist' && m.outcome === 'applied')
}

export function findLastAppliedVersion(
  messages: StudioMessage[],
  versions: StudioVersion[],
): StudioVersion | undefined {
  const last = findLastAppliedMessage(messages)
  if (!last?.versionId) return versions[0]
  return versions.find((v) => v.id === last.versionId) ?? versions[0]
}
