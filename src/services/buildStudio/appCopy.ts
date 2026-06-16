import type { AppCopy, GeneratedApp, StudioTemplate } from '../../types/studio'
import type { BuildContext } from './types'

function localeFromLanguage(language?: string): 'es' | 'en' {
  return language?.toLowerCase().startsWith('span') || language?.toLowerCase() === 'es' ? 'es' : 'en'
}

function isSalonIdea(idea: string): boolean {
  return /peluquer|salon|salón|barber|turno|agend|appoint|hair|nail|estetic|spa|barbershop/i.test(idea)
}

export function buildAppCopy(ctx: BuildContext, template: StudioTemplate): AppCopy {
  const locale = localeFromLanguage(ctx.language)
  const market = ctx.market?.trim() || ctx.buildName
  const salon = template === 'booking' || isSalonIdea(ctx.originalIdea)

  if (salon) {
    return locale === 'es'
      ? {
          locale,
          market,
          currency: ctx.currency,
          headline: 'Agendá tu turno sin llamar ni mandar WhatsApp',
          subheadline:
            'Tus clientes eligen horario en segundos. Vos ves la agenda del día, recordatorios y disponibilidad en un solo lugar.',
          primaryCta: 'Reservar turno',
          stackNote: ctx.stack?.length ? `Stack planificado: ${ctx.stack.join(', ')}` : undefined,
        }
      : {
          locale,
          market,
          currency: ctx.currency,
          headline: 'Book appointments without phone tag',
          subheadline:
            'Clients pick a time in seconds. You see today’s schedule, reminders, and availability in one place.',
          primaryCta: 'Book now',
          stackNote: ctx.stack?.length ? `Planned stack: ${ctx.stack.join(', ')}` : undefined,
        }
  }

  const byTemplate: Record<StudioTemplate, AppCopy> = {
    booking: {
      locale,
      market,
      currency: ctx.currency,
      headline: locale === 'es' ? 'Reservá en minutos' : 'Book in minutes',
      subheadline:
        locale === 'es'
          ? 'Turnos online para tu negocio — clientes eligen, vos controlás la agenda.'
          : 'Online booking for your business — clients choose, you control the schedule.',
      primaryCta: locale === 'es' ? 'Reservar' : 'Book now',
      stackNote: ctx.stack?.join(', '),
    },
    marketplace: {
      locale,
      market,
      currency: ctx.currency,
      headline: locale === 'es' ? `Encontrá lo que necesitás en ${market}` : `Find what you need in ${market}`,
      subheadline:
        locale === 'es'
          ? 'Listados, búsqueda y perfiles en un solo lugar.'
          : 'Listings, search, and profiles in one place.',
      primaryCta: locale === 'es' ? 'Explorar' : 'Explore',
      stackNote: ctx.stack?.join(', '),
    },
    ecommerce: {
      locale,
      market,
      currency: ctx.currency,
      headline: locale === 'es' ? 'Comprá con confianza' : 'Shop with confidence',
      subheadline:
        locale === 'es' ? 'Catálogo, carrito y checkout listos para vender.' : 'Catalog, cart, and checkout ready to sell.',
      primaryCta: locale === 'es' ? 'Ver productos' : 'Browse products',
      stackNote: ctx.stack?.join(', '),
    },
    landing: {
      locale,
      market,
      currency: ctx.currency,
      headline: locale === 'es' ? 'Sumate a la lista de espera' : 'Join the waitlist',
      subheadline:
        locale === 'es' ? 'Sé de los primeros en probarlo.' : 'Be the first to try it.',
      primaryCta: locale === 'es' ? 'Quiero acceso' : 'Get early access',
      stackNote: ctx.stack?.join(', '),
    },
    community: {
      locale,
      market,
      currency: ctx.currency,
      headline: locale === 'es' ? 'Tu comunidad, un solo lugar' : 'Your community, one home',
      subheadline:
        locale === 'es' ? 'Miembros, contenido y conversación.' : 'Members, content, and conversation.',
      primaryCta: locale === 'es' ? 'Unirme' : 'Join',
      stackNote: ctx.stack?.join(', '),
    },
    'job-board': {
      locale,
      market,
      currency: ctx.currency,
      headline: locale === 'es' ? 'Trabajos que importan' : 'Jobs that matter',
      subheadline:
        locale === 'es' ? 'Publicá y encontrá roles en minutos.' : 'Post and find roles in minutes.',
      primaryCta: locale === 'es' ? 'Ver empleos' : 'View jobs',
      stackNote: ctx.stack?.join(', '),
    },
    dashboard: {
      locale,
      market,
      currency: ctx.currency,
      headline: locale === 'es' ? 'Panel interno claro' : 'A clear internal dashboard',
      subheadline:
        locale === 'es' ? 'Métricas y acciones para tu equipo.' : 'Metrics and actions for your team.',
      primaryCta: locale === 'es' ? 'Abrir panel' : 'Open dashboard',
      stackNote: ctx.stack?.join(', '),
    },
    directory: {
      locale,
      market,
      currency: ctx.currency,
      headline: locale === 'es' ? `Directorio de ${market}` : `${market} directory`,
      subheadline:
        locale === 'es' ? 'Descubrí opciones con filtros claros.' : 'Discover options with clear filters.',
      primaryCta: locale === 'es' ? 'Buscar' : 'Search',
      stackNote: ctx.stack?.join(', '),
    },
    'ai-tool': {
      locale,
      market,
      currency: ctx.currency,
      headline: locale === 'es' ? 'IA que hace el trabajo por vos' : 'AI that does the work for you',
      subheadline:
        locale === 'es' ? 'Un flujo simple, resultados claros.' : 'One simple flow, clear outcomes.',
      primaryCta: locale === 'es' ? 'Probar' : 'Try it',
      stackNote: ctx.stack?.join(', '),
    },
    saas: {
      locale,
      market,
      currency: ctx.currency,
      headline: locale === 'es' ? `Tu producto para ${market}` : `Your product for ${market}`,
      subheadline:
        locale === 'es'
          ? 'Empezá con un MVP enfocado en valor real.'
          : 'Start with an MVP focused on real value.',
      primaryCta: locale === 'es' ? 'Empezar' : 'Get started',
      stackNote: ctx.stack?.join(', '),
    },
  }

  return byTemplate[template]
}

export function defaultCopyForTemplate(template: StudioTemplate, buildName: string): AppCopy {
  return buildAppCopy(
    { buildName, originalIdea: '', market: buildName, language: 'English', currency: 'USD', modules: [], stack: [] },
    template,
  )
}

export function withCopy(app: GeneratedApp, copy: AppCopy): GeneratedApp {
  return { ...app, copy }
}
