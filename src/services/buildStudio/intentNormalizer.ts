import type { StudioIntent } from '../../types/studio'
import { detectInputLanguage, type InputLanguage } from '../../lib/detectLanguage'

export type { StudioIntent }

export interface NormalizedIntent {
  intent: StudioIntent
  language: InputLanguage
  raw: string
}

function norm(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
}

/** Order matters — more specific patterns before general ones. */
const RULES: { intent: StudioIntent; patterns: RegExp[] }[] = [
  {
    intent: 'generate_mvp',
    patterns: [
      /\b(generate|create|make|build)\s+(the\s+)?(mvp|app)\b/,
      /\b(make|build)\s+the\s+app\b/,
      /\b(haceme|hacé|hacer|creame|creá|crear|genera|generá|generar)\s+(la\s+)?(app|aplicaci[oó]n|mvp)\b/,
      /\b(hacer|generar)\s+(el\s+)?mvp\b/,
      /\bhola\b.*\b(haceme|hacer|crear)\b/,
    ],
  },
  {
    intent: 'generate_phase_two',
    patterns: [/\bphase\s*2\b/, /\bfase\s*2\b/, /\bsegunda\s+fase\b/],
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
      /\bpayments?\s+(and|&)\s+billing\b/,
    ],
  },
  {
    intent: 'add_auth',
    patterns: [
      /\b(add|enable)\s+(login|auth|authentication)\b/,
      /\b(agrega|agregá|agregar)\s+(login|auth|autenticaci[oó]n)\b/,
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
    intent: 'improve_design',
    patterns: [
      /\bimprove\s+design\b/,
      /\bpremium\b/,
      /\blinear\b/,
      /\b(mejorar|mejorá)\s+(el\s+)?dise[nñ]o\b/,
      /\bdise[nñ]o\s+premium\b/,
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

  for (const rule of RULES) {
    if (rule.patterns.some((p) => p.test(c))) {
      return { intent: rule.intent, language, raw }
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
