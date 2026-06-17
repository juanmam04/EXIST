import type { StudioMessage } from '../types/studio'
import { normalizeStudioIntent } from '../services/buildStudio/intentNormalizer'

export type ConversationGoal = 'design' | 'color' | 'copy' | 'add_feature' | 'general'

export interface ResolvedPrompt {
  text: string
  fromContext: boolean
  ack?: string
  screen?: string
  goal?: ConversationGoal
}

const SCREEN_ALIASES: Record<string, string> = {
  login: 'login',
  ingresar: 'login',
  ingreso: 'login',
  signin: 'login',
  'sign in': 'login',
  landing: 'home',
  home: 'home',
  inicio: 'home',
  principal: 'home',
  checkout: 'checkout',
  pago: 'checkout',
  pagos: 'checkout',
  admin: 'admin',
  dashboard: 'dashboard',
  panel: 'dashboard',
  reservas: 'booking',
  reserva: 'booking',
  booking: 'booking',
  turnos: 'booking',
  precios: 'pricing',
  pricing: 'pricing',
}

const FOLLOW_UP_RE =
  /\b(digo|decia|decía|me refiero|queria decir|quería decir|eso|esa|ese|ahi|ahí|lo mismo|la misma|no eso|no ese|te decia|te decía|hablaba de|me referia|me refería)\b/i

const DESIGN_RE = /\b(diseño|diseñ|estilo|visual|premium|layout|pantalla|screen|ui|feo|fea|mejor)\b/i
const COLOR_RE = /\b(color|colores|fondo|background|boton|botón|button|accent)\b/i
const COPY_RE = /\b(copy|texto|textos|titulo|título|headline|cta)\b/i

function norm(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
}

function messageText(m: StudioMessage): string {
  return [m.command, m.content].filter(Boolean).join(' ')
}

function extractScreen(text: string): string | undefined {
  const c = norm(text)
  for (const [alias, screen] of Object.entries(SCREEN_ALIASES)) {
    if (new RegExp(`\\b${alias.replace(/\s+/g, '\\s+')}\\b`).test(c)) return screen
  }
  return undefined
}

function inferGoal(messages: StudioMessage[], current: string): ConversationGoal {
  const blob = [...messages.slice(-10).map(messageText), current].join(' ')
  const c = norm(blob)
  if (DESIGN_RE.test(c)) return 'design'
  if (COLOR_RE.test(c)) return 'color'
  if (COPY_RE.test(c)) return 'copy'
  if (/\b(agrega|agregá|agregar|add|enable)\b/.test(c)) return 'add_feature'
  return 'general'
}

function isFollowUpShape(text: string): boolean {
  const c = norm(text)
  const words = c.split(/\s+/).filter(Boolean)
  if (FOLLOW_UP_RE.test(c)) return true
  if (words.length <= 6 && /\b(m[aá]s|no,|premium|profesional|moderno|clean|lindo)\b/.test(c)) return true
  if (words.length <= 9 && extractScreen(c) && normalizeStudioIntent(text).intent === 'unknown') return true
  return false
}

function buildCommand(screen: string, goal: ConversationGoal, lang: 'es' | 'en'): string {
  const screenEs: Record<string, string> = {
    login: 'login',
    home: 'pantalla principal',
    checkout: 'checkout',
    admin: 'admin',
    dashboard: 'panel',
    booking: 'reservas',
    pricing: 'precios',
  }
  const screenEn: Record<string, string> = {
    login: 'login',
    home: 'home screen',
    checkout: 'checkout',
    admin: 'admin',
    dashboard: 'dashboard',
    booking: 'booking',
    pricing: 'pricing',
  }

  if (goal === 'design') {
    return lang === 'es'
      ? `mejorá el diseño premium de la pantalla de ${screenEs[screen] ?? screen}`
      : `improve premium design of the ${screenEn[screen] ?? screen} screen`
  }
  if (goal === 'color') {
    return lang === 'es'
      ? `mejorá los colores de la pantalla de ${screenEs[screen] ?? screen}`
      : `improve colors on the ${screenEn[screen] ?? screen} screen`
  }
  if (goal === 'copy') {
    return lang === 'es'
      ? `mejorá los textos de la pantalla de ${screenEs[screen] ?? screen}`
      : `improve copy on the ${screenEn[screen] ?? screen} screen`
  }
  if (goal === 'add_feature' && screen === 'login') {
    return lang === 'es' ? 'agregá login' : 'add login'
  }
  return lang === 'es'
    ? `mejorá el diseño de la pantalla de ${screenEs[screen] ?? screen}`
    : `improve design of the ${screenEn[screen] ?? screen} screen`
}

function buildAck(screen: string, goal: ConversationGoal, lang: 'es' | 'en'): string {
  const labelsEs: Record<string, string> = {
    login: 'el login',
    home: 'la pantalla principal',
    checkout: 'el checkout',
    admin: 'el admin',
    dashboard: 'el panel',
    booking: 'las reservas',
    pricing: 'los precios',
  }
  const labelsEn: Record<string, string> = {
    login: 'the login screen',
    home: 'the home screen',
    checkout: 'checkout',
    admin: 'admin',
    dashboard: 'the dashboard',
    booking: 'booking',
    pricing: 'pricing',
  }
  const label = lang === 'es' ? labelsEs[screen] ?? screen : labelsEn[screen] ?? screen
  if (goal === 'design') {
    return lang === 'es' ? `te referís al diseño de ${label}` : `you mean the design of ${label}`
  }
  return lang === 'es' ? `te referís a ${label}` : `you mean ${label}`
}

/** Expand short follow-ups using recent chat (e.g. "el diseño del login digo"). */
export function resolvePromptWithContext(
  prompt: string,
  messages: StudioMessage[],
): ResolvedPrompt {
  const trimmed = prompt.trim()
  if (!trimmed) return { text: trimmed, fromContext: false }

  if (normalizeStudioIntent(trimmed).intent !== 'unknown') {
    return { text: trimmed, fromContext: false }
  }

  if (!isFollowUpShape(trimmed)) {
    return { text: trimmed, fromContext: false }
  }

  const lang = trimmed.match(/[áéíóúñ¿¡]/i) ? 'es' : 'en'
  const prior = messages.filter((m) => m.role === 'user' || m.role === 'exist')
  const screen =
    extractScreen(trimmed) ??
    extractScreen(prior.map(messageText).join(' ')) ??
    'home'
  const goal = inferGoal(prior, trimmed)

  if (goal === 'general' && !extractScreen(trimmed)) {
    const c = norm(trimmed)
    if (/\b(m[aá]s|premium|profesional|moderno|clean|lindo|startup)\b/.test(c)) {
      return {
        text: lang === 'es' ? 'mejorá el diseño premium' : 'improve premium design',
        fromContext: true,
        ack: lang === 'es' ? 'querés seguir mejorando el diseño' : 'you want to keep improving the design',
        goal: 'design',
      }
    }
    return { text: trimmed, fromContext: false }
  }

  return {
    text: buildCommand(screen, goal === 'general' ? 'design' : goal, lang as 'es' | 'en'),
    fromContext: true,
    ack: buildAck(screen, goal === 'general' ? 'design' : goal, lang as 'es' | 'en'),
    screen,
    goal: goal === 'general' ? 'design' : goal,
  }
}
