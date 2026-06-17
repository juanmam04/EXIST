import type { Build } from '../../types/build'
import { buildContextFromBuild, mapProductType } from '../buildStudio/types'

export interface ProductBrief {
  productName: string
  productCategory: string
  targetUsers: string[]
  coreProblem: string
  productPromise: string
  primaryUserFlow: string
  secondaryUserFlow: string
  mvpScreens: string[]
  phaseTwoScreens: string[]
  notInV1: string[]
  requiredModules: string[]
  recommendedModules: string[]
  designDirection: string
  copyDirection: string
  market: string
  language: 'es' | 'en'
  currency?: string
}

function detectLanguage(build: Build): 'es' | 'en' {
  const lang = build.buildConfig?.language?.toLowerCase() ?? ''
  if (lang.startsWith('span') || lang === 'es') return 'es'
  if (lang.startsWith('en') || lang === 'english') return 'en'
  const idea = `${build.originalIdea} ${build.name}`.toLowerCase()
  if (/\b(peluquer|turno|reserv|agend|salon|peluquería)\b/.test(idea)) return 'es'
  return 'es'
}

function inferCategory(build: Build): string {
  const explicit = build.buildConfig?.productType
  if (explicit === 'landing') return 'landing'
  if (explicit === 'marketplace') return 'marketplace'
  if (explicit === 'ecommerce') return 'ecommerce'
  if (explicit === 'ai-tool') return 'ai_tool'
  if (explicit === 'booking') return 'booking_saas'

  const template = mapProductType(explicit)
  const idea = `${build.originalIdea} ${build.name}`.toLowerCase()
  if (template === 'booking' || /\b(turno|reserv|agend|booking|appointment|salon|peluquer)\b/.test(idea)) {
    return 'booking_saas'
  }
  if (template === 'marketplace') return 'marketplace'
  if (template === 'ecommerce') return 'ecommerce'
  if (template === 'ai-tool') return 'ai_tool'
  return 'saas'
}

function bookingBrief(build: Build, locale: 'es' | 'en'): ProductBrief {
  const name = build.name
  const market = build.buildConfig?.market ?? build.buildConfig?.country ?? (locale === 'es' ? 'Argentina' : 'Global')
  if (locale === 'es') {
    return {
      productName: name,
      productCategory: 'booking_saas',
      targetUsers: ['clientes que reservan turnos', 'dueños de peluquerías y salones'],
      coreProblem:
        'Los clientes necesitan reservar turnos sin llamar ni mandar WhatsApp. Los dueños necesitan dejar de manejar la agenda en papel o mensajes.',
      productPromise: 'Reservas online claras, agenda ordenada y menos fricción para el negocio local.',
      primaryUserFlow: 'El cliente elige servicio, horario y confirma el turno.',
      secondaryUserFlow: 'El dueño gestiona disponibilidad y ve la agenda del día.',
      mvpScreens: ['Home', 'Booking', 'Confirmation', 'Owner Dashboard', 'Availability', 'Login'],
      phaseTwoScreens: ['Admin', 'Reviews', 'Payments'],
      notInV1: [
        'marketplace de salones',
        'pagos online',
        'app móvil nativa',
        'reseñas públicas',
        'multi-sucursal enterprise',
      ],
      requiredModules: ['booking', 'auth'],
      recommendedModules: ['admin', 'payments'],
      designDirection: 'premium, claro, amigable para negocio local, enfocado en reservas, no técnico',
      copyDirection: 'específico del salón y la reserva, sin placeholders genéricos',
      market,
      language: locale,
      currency: build.buildConfig?.currency,
    }
  }
  return {
    productName: name,
    productCategory: 'booking_saas',
    targetUsers: ['clients booking appointments', 'salon owners'],
    coreProblem: 'Clients need to book without calls or endless messages. Owners need to stop managing on paper.',
    productPromise: 'Clear online booking and an organized daily schedule.',
    primaryUserFlow: 'Client picks service, time slot, and confirms.',
    secondaryUserFlow: 'Owner manages availability and daily agenda.',
    mvpScreens: ['Home', 'Booking', 'Confirmation', 'Owner Dashboard', 'Availability', 'Login'],
    phaseTwoScreens: ['Admin', 'Reviews', 'Payments'],
    notInV1: ['salon marketplace', 'online payments', 'native mobile app', 'public reviews', 'enterprise multi-branch'],
    requiredModules: ['booking', 'auth'],
    recommendedModules: ['admin', 'payments'],
    designDirection: 'premium, clear, local-business friendly, booking-focused',
    copyDirection: 'salon-specific booking copy, no generic placeholders',
    market,
    language: locale,
    currency: build.buildConfig?.currency,
  }
}

function genericSaasBrief(build: Build, locale: 'es' | 'en', category: string): ProductBrief {
  const name = build.name
  const idea = build.originalIdea?.slice(0, 120) || name
  return {
    productName: name,
    productCategory: category,
    targetUsers: locale === 'es' ? ['usuarios finales', 'equipo operador'] : ['end users', 'operators'],
    coreProblem: idea,
    productPromise: locale === 'es' ? `${name} resuelve un problema concreto con un flujo simple.` : `${name} solves a concrete problem with a simple flow.`,
    primaryUserFlow: locale === 'es' ? 'Descubrir valor → probar → convertir' : 'Discover value → try → convert',
    secondaryUserFlow: locale === 'es' ? 'Gestionar uso y resultados' : 'Manage usage and outcomes',
    mvpScreens: ['Home', 'Dashboard', 'Login'],
    phaseTwoScreens: ['Admin', 'Settings'],
    notInV1: locale === 'es' ? ['marketplace', 'pagos avanzados', 'app móvil'] : ['marketplace', 'advanced payments', 'mobile app'],
    requiredModules: [],
    recommendedModules: ['auth'],
    designDirection: locale === 'es' ? 'claro, moderno, orientado a producto' : 'clear, modern, product-led',
    copyDirection: locale === 'es' ? 'específico del producto, sin genéricos' : 'product-specific, no generic filler',
    market: build.buildConfig?.market ?? '',
    language: locale,
    currency: build.buildConfig?.currency,
  }
}

export function getOrCreateProductBrief(build: Build): ProductBrief {
  const locale = detectLanguage(build)
  const category = inferCategory(build)
  if (category === 'booking_saas') return bookingBrief(build, locale)
  return genericSaasBrief(build, locale, category)
}

export function briefContextLine(brief: ProductBrief, locale: 'es' | 'en'): string {
  if (brief.productCategory === 'booking_saas') {
    return locale === 'es'
      ? `Usando ${brief.productName} como booking SaaS para peluquerías y salones.`
      : `Using ${brief.productName} as booking SaaS for salons.`
  }
  return locale === 'es'
    ? `Usando ${brief.productName} como ${brief.productCategory.replace('_', ' ')}.`
    : `Using ${brief.productName} as ${brief.productCategory.replace('_', ' ')}.`
}

export function enrichedBuildContext(build: Build) {
  const base = buildContextFromBuild(build)
  const brief = getOrCreateProductBrief(build)
  const productType =
    build.buildConfig?.productType && build.buildConfig.productType !== 'saas'
      ? build.buildConfig.productType
      : brief.productCategory === 'booking_saas'
        ? 'booking'
        : base.productType
  return {
    ...base,
    productType,
    market: base.market || brief.market,
    language: brief.language === 'es' ? 'Spanish' : 'English',
    currency: base.currency || brief.currency,
  }
}
