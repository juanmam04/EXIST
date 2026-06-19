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

const COLOR_MAP: Record<string, string> = {
  azul: '#0A84FF',
  blue: '#0A84FF',
  rojo: '#FF3B30',
  red: '#FF3B30',
  verde: '#34C759',
  green: '#34C759',
  negro: '#111111',
  black: '#111111',
  blanco: '#F5F5F5',
  white: '#F5F5F5',
}

function extractAccentColor(c: string): string | undefined {
  for (const [name, hex] of Object.entries(COLOR_MAP)) {
    if (new RegExp(`\\b${name}\\b`).test(c)) return hex
  }
  return undefined
}

const SCREEN_ALIASES: Record<string, string> = {
  login: 'login',
  ingresar: 'login',
  ingreso: 'login',
  signin: 'login',
  landing: 'home',
  home: 'home',
  inicio: 'home',
  checkout: 'checkout',
  pago: 'checkout',
  pagos: 'checkout',
  admin: 'admin',
  dashboard: 'dashboard',
  panel: 'dashboard',
  reservas: 'booking',
  reserva: 'booking',
  booking: 'booking',
  precios: 'pricing',
  pricing: 'pricing',
}

function extractScreen(c: string): string | undefined {
  for (const [alias, screen] of Object.entries(SCREEN_ALIASES)) {
    if (new RegExp(`\\b${alias}\\b`).test(c)) return screen
  }
  return undefined
}

function isIgnoreCommand(c: string): boolean {
  return /\b(ignorar|ignore)\b/.test(c) && /\b(email|enlace|link|url)\b/.test(c)
}

function isEmailActionCommand(c: string): boolean {
  return EMAIL_ACTION_RE.test(c)
}

const EMAIL_ACTION_RE = /\b(agrega|agregá|agregar|add|usa|usá|use)\b.*@/

function norm(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
}

/** Exact phrases from UI chips / common user input */
/** Fallback aliases for offline/tests — Build Studio uses AI first when project files exist. */
const EXACT_ALIASES: Record<string, StudioIntent> = {
  'generar mvp': 'generate_mvp',
  'generate mvp': 'generate_mvp',
  'generar la app': 'generate_mvp',
  'haceme la app': 'generate_mvp',
  'creame la app': 'generate_mvp',
  'haceme todo el producto': 'generate_mvp',
  'haceme todo': 'generate_mvp',
  'generar fase 2': 'generate_phase_two',
  'genera la fase 2': 'generate_phase_two',
  'fase 2': 'generate_phase_two',
  'phase 2': 'generate_phase_two',
  'mejorar diseño': 'improve_design',
  'mejora el diseño': 'improve_design',
  'mejorá el diseño': 'improve_design',
  'ponele un fondo interactivo': 'add_interactive_background',
  'pon un fondo interactivo': 'add_interactive_background',
  'add interactive background': 'add_interactive_background',
  'mejorame toda la pagina': 'improve_current_page_professionally',
  'mejorá toda la página': 'improve_current_page_professionally',
  'mejorame la pagina': 'improve_current_page_professionally',
  'mejorá la página': 'improve_current_page_professionally',
  'hacela profesional': 'improve_current_page_professionally',
  'que sea profesional': 'improve_current_page_professionally',
  'hacela más profesional': 'improve_current_page_professionally',
  'hacelo más serio': 'improve_current_page_professionally',
  'hacelo más premium': 'improve_current_page_professionally',
  'hacelo mas premium': 'improve_current_page_professionally',
  'hacelo más lindo': 'improve_current_page_professionally',
  'hacelo mas lindo': 'improve_current_page_professionally',
  'mejorame toda la landing': 'improve_current_page_professionally',
  'mejorá toda la landing': 'improve_current_page_professionally',
  'mejorá la landing': 'improve_current_page_professionally',
  'más premium': 'improve_current_page_professionally',
  'mas premium': 'improve_current_page_professionally',
  'más moderno': 'improve_design',
  'más clean': 'improve_design',
  'más startup': 'improve_design',
  'improve design': 'improve_design',
  'agregar login': 'add_auth',
  'agregá login': 'add_auth',
  'add login': 'add_auth',
  'qué falta para lanzar': 'blocking_launch',
  'que falta para lanzar': 'blocking_launch',
  "what's blocking launch": 'blocking_launch',
  'arreglar error': 'fix_error',
  'arreglá el error': 'fix_error',
  'fix current error': 'fix_error',
}

/** Order matters — more specific patterns before general ones. */
const RULES: { intent: StudioIntent; patterns: RegExp[] }[] = [
  {
    intent: 'generate_mvp',
    patterns: [
      /\b(generate|create|make|build)\s+(the\s+)?(mvp|app)\b/,
      /\b(make|build)\s+the\s+app\b/,
      /\b(haceme|hacé|hacer|creame|creá|crear|genera|generá|generar|armame|armá|armar|constru[ií]|desarroll)\w*\s+(la\s+)?(app|aplicaci[oó]n|mvp|producto|proyecto)\b/,
      /\b(haceme|hacé|creame|creá|armame|armá)\b.*\b(todo|producto|proyecto|completo|entero)\b/,
      /\b(todo|producto\s+completo)\b.*\b(haceme|hacé|crear|construir|armar)\b/,
      /\b(hacer|generar)\s+(el\s+)?mvp\b/,
      /\b(make|build)\s+(me\s+)?(the\s+)?(whole|entire|full)\s+(product|app|thing)\b/,
      /\b(build|make)\s+everything\b/,
      /\bhola\b.*\b(haceme|hacer|crear)\b/,
    ],
  },
  {
    intent: 'generate_phase_two',
    patterns: [
      /\bphase\s*2\b/,
      /\bfase\s*2\b/,
      /\b(genera|generá|generar)\s+(la\s+)?fase\s*2\b/,
      /\bsegunda\s+fase\b/,
    ],
  },
  {
    intent: 'blocking_launch',
    patterns: [
      /\bwhat'?s?\s+blocking\s+launch\b/,
      /\bblocking\s+launch\b/,
      /\blaunch\s+blockers?\b/,
      /\b(qu[eé]|que)\s+falta\s+para\s+lanzar\b/,
      /\bfalta\s+para\s+lanzar\b/,
      /\bqu[eé]\s+impide\s+lanzar\b/,
    ],
  },
  {
    intent: 'prepare_launch',
    patterns: [/\bprepare\s+launch\b/, /\bprepar(ar|á)\s+(el\s+)?lanzamiento\b/],
  },
  {
    intent: 'change_primary_button_color',
    patterns: [
      /\b(change|set|make)\b.*\b(button|cta)\b.*\bblue\b/,
      /\b(blue|azul)\b.*\b(button|bot[oó]n|cta)\b/,
      /\b(cambia|cambiá|cambiar)\b.*\b(bot[oó]n|cta)\b.*\b(azul|blue)\b/,
      /\b(bot[oó]n|cta)\b.*\b(principal|primario)\b.*\b(azul|blue)\b/,
      /\b(cambia|cambiá|cambiar)\b.*\b(bot[oó]n|cta)\b/,
      /\b(change|set)\b.*\b(button|cta)\b/,
    ],
  },
  {
    intent: 'change_accent_color',
    patterns: [
      /\b(cambia|cambiá|cambiar|change|set|make)\b.*\b(bot[oó]n|cta)\b.*\b(rojo|red|verde|green|negro|black|blanco|white)\b/,
      /\b(bot[oó]n|cta)\b.*\b(principal|primario|primary)\b.*\b(rojo|red|verde|green)\b/,
      /\b(rojo|red|verde|green)\b.*\b(bot[oó]n|boton|cta)\b/,
    ],
  },
  {
    intent: 'change_background_color',
    patterns: [
      /\b(cambia|cambiá|cambiar|pon|poné|poner|hacé|hacer|make|set|change)\b.*\b(fondo|background|bg)\b.*\b(rojo|red|verde|green|azul|blue|negro|black|blanco|white)\b/,
      /\b(fondo|background|bg)\b.*\b(rojo|red|verde|green|azul|blue|negro|black|blanco|white)\b/,
      /\b(rojo|red|verde|green|azul|blue|negro|black|blanco|white)\b.*\b(fondo|background|bg)\b/,
      /\b(fondo|background)\s+(verde|green|rojo|red|azul|blue|negro|black|blanco|white)\b/,
    ],
  },
  {
    intent: 'add_mercado_pago',
    patterns: [
      /\bmercado\s*pago\b/,
      /\bmercadopago\b/,
      /\b(agrega|agregá|agregar|add)\b.*\bmercado\b/,
      /\bpagos?\b.*\bmercado\b/,
    ],
  },
  {
    intent: 'add_stripe',
    patterns: [/\bstripe\b/, /\b(agrega|agregá|add)\b.*\bstripe\b/],
  },
  {
    intent: 'add_payments',
    patterns: [
      /\b(add|enable)\s+payments?\b/,
      /\b(agrega|agregá|agregar)\s+pagos?\b/,
      /\b(agrega|agregá|agregar)\s+mercado\s*pago\b/,
      /\bpayments?\s+(and|&)\s+billing\b/,
    ],
  },
  {
    intent: 'add_auth',
    patterns: [
      /\b(add|enable)\s+(login|auth|authentication)\b/,
      /\b(agrega|agregá|agregar)\s+(login|auth|autenticaci[oó]n)\b/,
      /\b(agrega|agregá|agregar)\s+autenticacion\b/,
      /\bgoogle\s+auth\b/,
    ],
  },
  {
    intent: 'add_admin',
    patterns: [
      /\b(add|enable)\s+admin\b/,
      /\b(agrega|agregá|agregar)\s+(panel\s+de\s+)?admin\b/,
      /\badmin\s+panel\b/,
    ],
  },
  {
    intent: 'add_dashboard',
    patterns: [/\b(add|enable)\s+dashboard\b/, /\b(agrega|agregá|agregar)\s+dashboard\b/],
  },
  {
    intent: 'add_database',
    patterns: [/\b(add|enable)\s+database\b/, /\b(agrega|agregá|agregar)\s+(base\s+de\s+)?datos\b/],
  },
  {
    intent: 'add_provider_profiles',
    patterns: [/\bprovider\s+profiles?\b/, /\bperfiles?\s+de\s+proveedor\b/],
  },
  {
    intent: 'add_listings',
    patterns: [/\b(add|enable)\s+listings?\b/, /\b(agrega|agregá|agregar)\s+listados?\b/],
  },
  {
    intent: 'add_search',
    patterns: [/\b(add|enable)\s+search\b/, /\b(agrega|agregá|agregar)\s+b[uú]squeda\b/],
  },
  {
    intent: 'add_reviews',
    patterns: [
      /\b(add|enable)\s+reviews?\b/,
      /\b(agrega|agregá|agregar)\s+rese[nñ]as?\b/,
    ],
  },
  {
    intent: 'add_favorites',
    patterns: [/\b(add|enable)\s+favorites?\b/, /\b(agrega|agregá|agregar)\s+favoritos?\b/],
  },
  {
    intent: 'add_booking',
    patterns: [
      /\b(add|enable)\s+booking\b/,
      /\b(agrega|agregá|agregar)\s+reservas?\b/,
      /\b(agrega|agregá|agregar)\s+turnos?\b/,
      /\bappointment\b/,
    ],
  },
  {
    intent: 'add_product_catalog',
    patterns: [
      /\bproduct\s+catalog\b/,
      /\b(add|enable)\s+products?\b/,
      /\b(agrega|agregá|agregar)\s+cat[aá]logo\b/,
    ],
  },
  {
    intent: 'add_cart',
    patterns: [/\b(add|enable)\s+cart\b/, /\b(agrega|agregá|agregar)\s+carrito\b/],
  },
  {
    intent: 'add_checkout',
    patterns: [/\b(add|enable)\s+checkout\b/, /\b(agrega|agregá|agregar)\s+checkout\b/],
  },
  {
    intent: 'add_orders',
    patterns: [/\b(add|enable)\s+orders?\b/, /\b(agrega|agregá|agregar)\s+pedidos?\b/],
  },
  {
    intent: 'add_inventory',
    patterns: [/\b(add|enable)\s+inventory\b/, /\b(agrega|agregá|agregar)\s+inventario\b/],
  },
  {
    intent: 'add_pricing',
    patterns: [/\b(add|enable)\s+pricing\b/, /\b(agrega|agregá|agregar)\s+precios?\b/],
  },
  {
    intent: 'summarize_changes',
    patterns: [
      /\bqu[eé]\s+cambiaste\b/,
      /\bqu[eé]\s+cambios?\s+hiciste\b/,
      /\bwhat\s+did\s+you\s+change\b/,
      /\bwhat\s+changed\b/,
      /\bresum[ií]\s+(el\s+)?ultimo\s+cambio\b/,
      /\búltimo\s+cambio\b/,
    ],
  },
  {
    intent: 'add_interactive_background',
    patterns: [
      /\b(fondo|background|bg)\b.*\b(interactivo|interactive|animado|animated|movimiento)\b/,
      /\b(interactivo|interactive|animado|animated)\b.*\b(fondo|background|bg)\b/,
      /\b(pon|poné|poner|agrega|agregá|agregar|add)\b.*\b(fondo|background)\b.*\b(interactivo|interactive)\b/,
      /\badd\b.*\b(interactive|animated)\b.*\b(background|bg)\b/,
      /\bagregale?\s+movimiento\b/,
      /\bdale\s+m[aá]s\s+vida\b/,
    ],
  },
  {
    intent: 'improve_current_page_professionally',
    patterns: [
      /\b(mejorame|mejorá|mejora|improve)\b.*\b(toda?\s+la?\s+)?(pagina|página|page|landing)\b/,
      /\b(mejorame|mejorá|mejora)\b.*\b(toda?\s+)?landing\b/,
      /\b(hacel[ao]|make\s+it)\b.*\b(profesional|professional|premium|polished|serio)\b/,
      /\bque\s+sea\s+profesional\b/,
      /\bque\s+parezca\s+(una\s+)?(startup|app\s+real|profesional)\b/,
      /\b(se\s+ve|looks?)\s+(muy\s+)?(basic[oa]|básic[oa])\b/,
      /\bparece\s+hech[ao]\s+por\s+un\s+ni[nñ]o\b/,
      /\b(mejorá|mejora|improve)\b.*\btodo\s+el\s+dise[nñ]o\b/,
      /\bdale\s+m[aá]s\s+nivel\b/,
      /\bhacel[ao]\s+m[aá]s\s+(serio|lindo|premium)\b/,
      /\bimprove\s+the\s+(whole|entire)\s+(page|design|landing)\b/,
      /\bmake\s+the\s+(page|landing)\s+(professional|better)\b/,
      /\bmake\s+it\s+look\s+professional\b/,
      /\bit\s+looks?\s+too\s+basic\b/,
      /\bmake\s+it\s+less\s+basic\b/,
      /\bmake\s+it\s+more\s+polished\b/,
      /\bmake\s+it\s+premium\b/,
      /\bmake\s+it\s+look\s+like\s+a\s+real\s+startup\b/,
      /\bmake\s+the\s+landing\s+better\b/,
      /\bno\s+mejoraste\s+nada\b/,
      /\bno\s+mejor[oó]\b/,
      /\bno\s+cambiaste\s+nada\b/,
      /\bno\s+(hiciste|aplicaste)\s+nada\b/,
      /\bnada\s+cambi[oó]\b/,
      /\bsigue\s+igual\b/,
      /\best[aá]\s+igual\b/,
      /\bstill\s+looks?\s+the\s+same\b/,
      /\byou\s+didn'?t\s+improve\b/,
      /\bnothing\s+changed\b/,
    ],
  },
  {
    intent: 'change_design_variant',
    patterns: [
      /\botro\s+dise[nñ]o\b/,
      /\bdise[nñ]o\s+(diferente|nuevo|otro)\b/,
      /\bcambia(r)?\s+(el\s+)?dise[nñ]o\b/,
      /\bproba(r)?\s+otro\s+estilo\b/,
      /\banother\s+design\b/,
      /\bdifferent\s+(design|look|style)\b/,
      /\bchange\s+(the\s+)?(design|look|style)\b/,
      /\btry\s+a\s+different\s+(design|look|style)\b/,
      /\bnew\s+(look|style)\b/,
    ],
  },
  {
    intent: 'improve_screen_design',
    patterns: [
      /\b(mejor[aá]|improve)\b.*\b(disen[oó]|design)\b.*\b(login|landing|home|inicio|checkout|admin|dashboard|booking|pricing|reservas?|panel)\b/,
      /\b(disen[oó]|design)\b.*\b(login|landing|home|inicio|checkout|admin|dashboard|booking|pricing|reservas?|panel)\b/,
      /\b(login|landing|home|inicio|checkout|admin|dashboard|booking|pricing|reservas?|panel)\b.*\b(premium|disen[oó]|design|estilo)\b/,
      /\b(premium|profesional)\b.*\b(login|landing|home|inicio|checkout|admin|dashboard|booking|pricing|reservas?|panel)\b/,
      /\b(pantalla|screen)\b.*\b(login|home|checkout|admin|dashboard|booking|pricing)\b/,
    ],
  },
  {
    intent: 'improve_design',
    patterns: [
      /\bimprove\s+design\b/,
      /\bpremium\b/,
      /\blinear\b/,
      /\b(mejorar|mejorá|mejora)\s+(el\s+)?dise[nñ]o\b/,
      /\b(mejorá|mejora)\s+(la\s+)?landing\b/,
      /\b(mejorá|mejora)\s+(el\s+)?hero\b/,
      /\b(mejorá|mejora)\s+los\s+botones?\b/,
      /\b(mejorá|mejora)\s+el\s+copy\b/,
      /\bhacelo\s+m[aá]s\s+(lindo|linda|premium|profesional|moderno|clean|pro)\b/,
      /\bhacela\s+m[aá]s\s+(linda|premium|profesional)\b/,
      /\bmake\s+it\s+more\s+(premium|professional|modern|clean)\b/,
      /\bdise[nñ]o\s+premium\b/,
      /\bse\s+ve\s+(muy\s+)?(b[aá]sic[oa]|feo|fea|horrible|mal)\b/,
      /\bparece\s+hecho\s+por\s+un\s+ni[nñ]o\b/,
      /\bm[aá]s\s+(premium|moderno|clean|startup|profesional|pro)\b/,
      /\b(acomod[aá]|arregl[aá])\s+(la\s+)?pantalla\b/,
      /\blook(s)?\s+(bad|terrible|basic|awful)\b/,
    ],
  },
  {
    intent: 'fix_error',
    patterns: [
      /\bfix\b.*\berror\b/,
      /\barregl?[aoá]?\b.*\berror\b/,
      /\bfix\s+current\s+error\b/,
    ],
  },
]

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

  const alias = EXACT_ALIASES[c]
  if (alias) {
    return { intent: alias, language, raw }
  }

  // Screen-specific design (e.g. "diseño premium en login") before generic "diseño premium"
  const screenHint = extractScreen(c)
  if (
    screenHint &&
    /\b(premium|profesional|diseno|design|estilo|visual|mejorar|mejora|mejor|improve|pulir|layout|pantalla|screen)\b/.test(
      c,
    )
  ) {
    return { intent: 'improve_screen_design', language, raw, params: { screen: screenHint } }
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

  for (const rule of RULES) {
    if (rule.patterns.some((p) => p.test(c))) {
      const accentColor =
        rule.intent === 'change_accent_color' || rule.intent === 'change_primary_button_color'
          ? extractAccentColor(c) ?? '#0A84FF'
          : undefined
      const backgroundColor =
        rule.intent === 'change_background_color' ? extractAccentColor(c) ?? '#34C759' : undefined
      const screen = rule.intent === 'improve_screen_design' ? extractScreen(c) ?? 'home' : undefined
      return {
        intent: rule.intent,
        language,
        raw,
        params: backgroundColor
          ? { backgroundColor }
          : screen
            ? { screen }
            : accentColor
              ? { accentColor }
              : undefined,
      }
    }
  }

  return { intent: 'unknown', language, raw }
}

export function unsupportedIntentMessage(language: InputLanguage): string {
  if (language === 'es') {
    return 'No pude convertir eso en un cambio todavía. Puedo ayudarte con: generar MVP, cambiar diseño, agregar login, pagos, admin, catálogo, reservas, reseñas o revisar qué falta para lanzar.'
  }
  return "I couldn't turn that into a build change yet. I can help with: generate MVP, improve design, add auth, payments, admin, catalog, booking, reviews, or check launch blockers."
}

export function noMutationMessage(language: InputLanguage): string {
  if (language === 'es') {
    return 'No pude aplicar eso todavía. Probá pedirme generar el MVP, agregar auth, pagos, cambiar colores o agregar una página.'
  }
  return "I couldn't apply that yet. Try asking me to generate the MVP, add auth, payments, change colors, or add a page."
}
