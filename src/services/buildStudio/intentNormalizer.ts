import type { StudioIntent, StudioConversationMemory, StudioPreviewContext } from '../../types/studio'
import { detectInputLanguage, type InputLanguage } from '../../lib/detectLanguage'

export type { StudioIntent }

const EXIST_BLUE = '#0A84FF'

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

export interface IntentResolveContext {
  preview?: StudioPreviewContext
  memory?: StudioConversationMemory
  hasProjectFiles?: boolean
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

function isRestoreCommand(c: string): boolean {
  return (
    /\bvolv[eé]\s+(al\s+)?anterior\b/.test(c) ||
    /\brestore\s+previous\s+version\b/.test(c) ||
    /\bundo\s+last\s+change\b/.test(c) ||
    /\bdeshac[eé]\s+(el\s+)?(ultimo|último)\s+cambio\b/.test(c)
  )
}

function isPreviewErrorFixCommand(c: string): boolean {
  return (
    /\barregl(?:alo|ala|ar|o)?\b/.test(c) ||
    /\b(arregl[ao]|fix\s+it|fix\s+current\s+error|solucion[aá]|solucionalo)\b/.test(c) ||
    /\bfix\s+current\s+error\b/.test(c) ||
    /\bno\s+anda\b/.test(c) ||
    /\bqu[eé]\s+pas[oó]\b/.test(c) ||
    /\bwhy\s+is\s+it\s+broken\b/.test(c) ||
    (/\b(error|roto|broken)\b/.test(c) && /\b(arregl|fix|solucion)\b/.test(c))
  )
}

function isRefinePremium(c: string): boolean {
  return (
    /\bno\s*,?\s*m[aá]s\s+premium\b/.test(c) ||
    /\bmenos\s+exagerado\b/.test(c) ||
    /\bm[aá]s\s+premium\b/.test(c) ||
    /\bmore\s+premium\b/.test(c) ||
    /\bless\s+exaggerated\b/.test(c)
  )
}

function isAlsoPayments(c: string): boolean {
  return /\by\s+tambi[eé]n\s+pagos\b/.test(c) || /\band\s+also\s+payments\b/.test(c)
}

function matchGenerateMvp(c: string): boolean {
  return (
    /\b(haceme|hacé|hacela|gener[aá]|generate)\s+(la\s+)?(app|mvp)\b/.test(c) ||
    /\b(haceme|hacé)\s+la\s+app\b/.test(c) ||
    /\bgener[aá]\s+el\s+mvp\b/.test(c) ||
    /\bgenerate\s+mvp\b/.test(c) ||
    /\bbuild\s+(the\s+)?mvp\b/.test(c) ||
    /\bcre[aá]\s+(la\s+)?app\b/.test(c)
  )
}

function matchImprovePage(c: string): boolean {
  return (
    /\b(mejorame|mejorá|mejora|improve)\s+(toda\s+la\s+)?(pagina|página|page)\b/.test(c) ||
    /\b(mejorame|mejorá|mejora|improve)\s+(the\s+)?page\b/.test(c) ||
    /\bmejor[aá]\s+el\s+dise[nñ]o\b/.test(c) ||
    /\bimprove\s+(the\s+)?design\b/.test(c)
  )
}

/** Broad "make the whole app better" — common angry/vibe prompts. */
function matchBroadAppImprove(c: string): boolean {
  if (matchImprovePage(c) || matchProfessional(c)) return true
  if (/\b(mejorame|mejorá|mejora|improve)\s+(la\s+)?app\b/.test(c)) return true
  if (/\b(mejorame|mejorá|mejora|improve)\s+(the\s+)?app\b/.test(c)) return true
  if (
    /\b(mejorame|mejorá|mejora|improve)\b/.test(c) &&
    /\b(mil\s+veces|mucho\s+mejor|todo|toda|completa?|entera?)\b/.test(c)
  ) {
    return true
  }
  if (
    /\b(mejorame|mejorá|mejora|improve)\b/.test(c) &&
    /\b(responsive|celular|mobile|movil|móvil|iphone|android)\b/.test(c)
  ) {
    return true
  }
  return false
}

function matchAllPagesNeeded(c: string): boolean {
  return (
    /\b(todas?\s+las?\s+)?paginas?\s+necesarias\b/.test(c) ||
    /\btodas?\s+las?\s+paginas\b/.test(c) ||
    /\btodas?\s+las?\s+pantallas\b/.test(c) ||
    /\ball\s+(the\s+)?(needed\s+)?pages\b/.test(c) ||
    /\b(aplic[aá]|agreg[aá]|gener[aá]|hac[eé])\w*\s+.*\bpaginas\b/.test(c) ||
    /\b(aplic[aá]|agreg[aá]|gener[aá]|hac[eé])\w*\s+.*\bpantallas\b/.test(c)
  )
}

function matchProfessional(c: string): boolean {
  return (
    /\bque\s+sea\s+profesional\b/.test(c) ||
    /\bhacela\s+m[aá]s\s+profesional\b/.test(c) ||
    /\bmake\s+it\s+professional\b/.test(c) ||
    (/\bprofesional\b/.test(c) && /\b(mejor|hacel|make)\b/.test(c))
  )
}

function matchInteractiveBackground(c: string): boolean {
  return (
    /\b(ponele|ponle|agreg[aá]|add)\s+(un\s+)?fondo\s+interactivo\b/.test(c) ||
    /\badd\s+interactive\s+background\b/.test(c) ||
    /\bfondo\s+interactivo\b/.test(c) ||
    /\binteractive\s+background\b/.test(c)
  )
}

function matchAddLogin(c: string): boolean {
  return (
    /\b(agreg[aá]|add)\s+login\b/.test(c) ||
    /\b(agreg[aá]|add)\s+(auth|autenticaci[oó]n)\b/.test(c)
  )
}

function matchAddDashboard(c: string): boolean {
  return /\b(agreg[aá]|add)\s+dashboard\b/.test(c) || /\b(agreg[aá]|add)\s+panel\b/.test(c)
}

function matchAddAdmin(c: string): boolean {
  return /\b(agreg[aá]|add)\s+admin\b/.test(c) || /\b(agreg[aá]|add)\s+administrador\b/.test(c)
}

function matchAddMercadoPago(c: string): boolean {
  return /\b(agreg[aá]|add)\s+mercado\s+pago\b/.test(c) || /\bmercado\s+pago\b/.test(c)
}

function matchAddPayments(c: string): boolean {
  return (
    (/\b(agreg[aá]|add)\s+pagos\b/.test(c) || /\b(agreg[aá]|add)\s+payments\b/.test(c)) &&
    !matchAddMercadoPago(c)
  )
}

function matchBlockingLaunch(c: string): boolean {
  return (
    /\bwhat'?s?\s+blocking\s+launch\b/.test(c) ||
    /\bblocking\s+launch\b/.test(c) ||
    /\blaunch\s+blockers?\b/.test(c) ||
    /\b(qu[eé]|que)\s+falta\s+para\s+lanzar\b/.test(c) ||
    /\bfalta\s+para\s+lanzar\b/.test(c) ||
    /\bqu[eé]\s+impide\s+lanzar\b/.test(c)
  )
}

function matchSummarizeChanges(c: string): boolean {
  return (
    /\bqu[eé]\s+cambiaste\b/.test(c) ||
    /\bqu[eé]\s+cambios?\s+hiciste\b/.test(c) ||
    /\bwhat\s+did\s+you\s+change\b/.test(c) ||
    /\bwhat\s+changed\b/.test(c) ||
    /\bqu[eé]\s+cambió\b/.test(c) ||
    /\bresum[ií]\s+(el\s+)?ultimo\s+cambio\b/.test(c) ||
    /\búltimo\s+cambio\b/.test(c)
  )
}

function matchAccentColor(c: string, raw: string): NormalizedIntent['params'] | null {
  if (
    /\b(cambi[aá]|change)\s+(el\s+)?bot[oó]n\s+(principal\s+)?a\s+azul\b/.test(c) ||
    /\bchange\s+(the\s+)?(primary\s+)?button\s+(color\s+)?to\s+blue\b/.test(c)
  ) {
    return { accentColor: EXIST_BLUE }
  }
  const hex = raw.match(/#[0-9a-fA-F]{3,8}/)
  if (hex && /\b(cambi[aá]|change|color)\b/.test(c) && /\b(boton|bot[oó]n|button|accent)\b/.test(c)) {
    return { accentColor: hex[0] }
  }
  return null
}

function matchImproveScreen(c: string): { screen: string } | null {
  if (!/\b(mejor|mejorar|mejora|improve|pulir|arregl)\b/.test(c)) return null
  if (/\b(login|sign\s*-?\s*in|ingresar|acceso)\b/.test(c)) return { screen: 'login' }
  if (/\b(home|inicio|landing|principal)\b/.test(c)) return { screen: 'home' }
  if (/\b(dashboard|panel)\b/.test(c)) return { screen: 'dashboard' }
  if (/\b(pricing|precios|planes)\b/.test(c)) return { screen: 'pricing' }
  if (/\b(settings|configuraci[oó]n|ajustes)\b/.test(c)) return { screen: 'settings' }
  return { screen: 'home' }
}

function matchFixError(c: string): boolean {
  return (
    /\bfix\s+current\s+error\b/.test(c) ||
    /\barreg[aá]\s+(el\s+)?error\b/.test(c) ||
    /\bfix\s+(the\s+)?error\b/.test(c)
  )
}

function resolveFollowUpIntent(c: string, memory?: StudioConversationMemory): StudioIntent | null {
  if (!memory?.lastIntent) return null

  if (isRefinePremium(c)) {
    return 'improve_current_page_professionally'
  }

  if (isAlsoPayments(c)) {
    return 'add_payments'
  }

  if (/\b(aplic[aá]lo|apply\s+it|dale|hacelo|do\s+it)\b/.test(c) && memory.pendingPlan) {
    return memory.lastIntent
  }

  return null
}

/**
 * Resolve known builder intents locally before invoking the AI agent.
 */
export function normalizeStudioIntent(command: string, context?: IntentResolveContext): NormalizedIntent {
  const raw = command.trim()
  const language = detectInputLanguage(raw)
  const c = norm(raw)

  if (!c) {
    return { intent: 'unknown', language, raw }
  }

  if (isIgnoreCommand(c)) {
    return { intent: 'unknown', language, raw }
  }

  const previewHasError = context?.preview?.status === 'error'

  if (previewHasError && isPreviewErrorFixCommand(c)) {
    return { intent: 'fix_error', language, raw }
  }

  if (isRestoreCommand(c)) {
    return { intent: 'unknown', language, raw, params: { screen: '__restore__' } }
  }

  const followUp = resolveFollowUpIntent(c, context?.memory)
  if (followUp) {
    return { intent: followUp, language, raw }
  }

  if (matchSummarizeChanges(c)) {
    return { intent: 'summarize_changes', language, raw }
  }

  if (matchBlockingLaunch(c)) {
    return { intent: 'blocking_launch', language, raw }
  }

  if (matchFixError(c)) {
    return { intent: 'fix_error', language, raw }
  }

  if (matchGenerateMvp(c)) {
    return { intent: 'generate_mvp', language, raw }
  }

  if (matchBroadAppImprove(c)) {
    return { intent: 'improve_current_page_professionally', language, raw }
  }

  const screenImprove = matchImproveScreen(c)
  if (screenImprove) {
    return { intent: 'improve_screen_design', language, raw, params: screenImprove }
  }

  if (matchAllPagesNeeded(c)) {
    const intent = context?.hasProjectFiles ? 'generate_phase_two' : 'generate_mvp'
    return { intent, language, raw }
  }

  if (matchInteractiveBackground(c)) {
    return { intent: 'add_interactive_background', language, raw }
  }

  if (matchAddMercadoPago(c)) {
    return { intent: 'add_mercado_pago', language, raw }
  }

  if (matchAddPayments(c)) {
    return { intent: 'add_payments', language, raw }
  }

  if (matchAddLogin(c)) {
    return { intent: 'add_auth', language, raw }
  }

  if (matchAddDashboard(c)) {
    return { intent: 'add_dashboard', language, raw }
  }

  if (matchAddAdmin(c)) {
    return { intent: 'add_admin', language, raw }
  }

  const colorParams = matchAccentColor(c, raw)
  if (colorParams) {
    return { intent: 'change_primary_button_color', language, raw, params: colorParams }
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

export function isRestorePreviousVersionIntent(normalized: NormalizedIntent): boolean {
  return normalized.params?.screen === '__restore__'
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
