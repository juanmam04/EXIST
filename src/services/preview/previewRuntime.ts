import type { GeneratedApp, StudioPage, StudioTemplate } from '../../types/studio'
import type { AppConfigModel } from '../../types/projectFiles'
import { listFiles, readFile } from '../projectFiles/projectFileService'
import { defaultAppConfig, parseAppConfig } from '../projectFiles/projectTemplates'
import type { BuildContext } from '../buildStudio/types'
import { mapProductType } from '../buildStudio/types'
import { professionalLandingPreviewMeta, premiumLoginPreviewMeta } from '../buildStudio/designImprovements'

const PAGE_MAP: Record<string, StudioPage['type']> = {
  Home: 'landing',
  Login: 'login',
  Dashboard: 'dashboard',
  Admin: 'admin',
  Pricing: 'pricing',
  Checkout: 'checkout',
  Products: 'products',
  Listings: 'listings',
  Booking: 'booking',
  Orders: 'orders',
  Waitlist: 'waitlist',
}

function pageIdFromPath(path: string): string {
  const name = path.replace('src/pages/', '').replace('.tsx', '')
  return name === 'Home' ? 'home' : name.toLowerCase()
}

function configToGeneratedApp(config: AppConfigModel, ctx: BuildContext): GeneratedApp {
  const template = (config.productType || mapProductType(ctx.productType)) as StudioTemplate

  return {
    productType: template,
    theme: {
      style: config.theme.style,
      mode: config.theme.mode,
      accentColor: config.theme.accentColor,
      backgroundColor: config.theme.backgroundColor,
      interactiveBackground: config.theme.interactiveBackground,
    },
    copy: {
      locale: config.locale,
      market: config.market,
      currency: config.currency,
      headline: config.copy.headline,
      subheadline: config.copy.subheadline,
      primaryCta: config.copy.primaryCta,
      stackNote: config.stack?.length ? `Stack: ${config.stack.join(', ')}` : undefined,
    },
    pages: [],
    modules: {
      auth: { enabled: config.modules.auth, provider: 'email' },
      payments: { enabled: config.modules.payments, provider: config.modules.paymentsProvider },
      admin: { enabled: config.modules.admin },
      reviews: { enabled: config.modules.reviews },
      search: { enabled: config.modules.search },
      cart: { enabled: config.modules.cart },
      inventory: { enabled: false },
      database: { enabled: config.modules.database },
      deploy: { enabled: config.modules.deploy },
      github: { enabled: false },
      analytics: { enabled: config.modules.analytics },
      email: { enabled: false },
    },
    dataModel: ['users'],
    errors: [],
  }
}

export function getPreviewModel(buildId: string, ctx: BuildContext): GeneratedApp {
  const configFile = readFile(buildId, 'src/config/appConfig.ts')
  const config = (configFile && parseAppConfig(configFile.content)) || defaultAppConfig(ctx)
  const app = configToGeneratedApp(config, ctx)

  const pageFiles = listFiles(buildId).filter((f) => f.path.startsWith('src/pages/') && f.path.endsWith('.tsx'))

  if (pageFiles.length === 0) {
    app.pages = [{
      id: 'home',
      type: 'landing',
      title: config.locale === 'es' ? 'Inicio' : 'Home',
      sections: [],
    }]
    return app
  }

  app.pages = pageFiles.map((f) => {
    const component = f.path.replace('src/pages/', '').replace('.tsx', '')
    const nav = config.navItems.find((n) => n.id === pageIdFromPath(f.path) || n.label === component)
    const homeContent = component === 'Home' ? f.content : ''
    const hasInteractiveBg =
      config.theme.interactiveBackground ||
      homeContent.includes('interactive-bg-shell') ||
      f.content.includes('interactive-bg-shell')
    const isProfessionalLanding =
      component === 'Home' &&
      config.theme.style === 'premium' &&
      (homeContent.includes('home-professional') ||
        homeContent.includes('hero-premium') ||
        homeContent.includes('section-premium'))

    const isPremiumLogin =
      component === 'Login' &&
      (f.content.includes('login-shell') ||
        f.content.includes('login-form premium') ||
        (config.theme.style === 'premium' && f.content.includes('login-card')))

    if (isPremiumLogin) {
      const meta = premiumLoginPreviewMeta(config.locale)
      return {
        id: pageIdFromPath(f.path),
        type: 'login' as const,
        title: nav?.label ?? (config.locale === 'es' ? 'Ingresar' : 'Sign in'),
        sections: [meta.emailLabel, meta.passwordLabel],
        layout: 'premium_login' as const,
        sectionDetails: [
          { title: meta.eyebrow, body: meta.subtitle },
          { title: meta.title, body: meta.cta },
        ],
      }
    }

    if (isProfessionalLanding) {
      const meta = professionalLandingPreviewMeta(config, ctx)
      return {
        id: pageIdFromPath(f.path),
        type: 'landing' as const,
        title: nav?.label ?? (config.locale === 'es' ? 'Inicio' : 'Home'),
        sections: meta.howItWorks.map((s) => s.title),
        layout: 'professional' as const,
        sectionDetails: meta.howItWorks,
        audienceBlocks: [meta.forClients, meta.forOwners],
        benefits: meta.benefits,
        secondaryCta: meta.secondaryCta,
      }
    }

    if (hasInteractiveBg && component === 'Home') {
      return {
        id: pageIdFromPath(f.path),
        type: 'landing' as const,
        title: nav?.label ?? (config.locale === 'es' ? 'Inicio' : 'Home'),
        sections: config.locale === 'es' ? ['Propuesta', 'Cómo funciona', 'CTA'] : ['Value', 'How it works', 'CTA'],
      }
    }

    return {
      id: pageIdFromPath(f.path),
      type: PAGE_MAP[component] ?? 'custom',
      title: nav?.label ?? component,
      sections:
        component === 'Home'
          ? config.locale === 'es'
            ? ['Propuesta', 'Cómo funciona', 'CTA']
            : ['Value', 'How it works', 'CTA']
          : [],
    }
  })

  // Ensure nav order from config
  const ordered: StudioPage[] = []
  for (const nav of config.navItems) {
    const page = app.pages.find((p) => p.id === nav.id)
    if (page) ordered.push(page)
  }
  for (const p of app.pages) {
    if (!ordered.some((o) => o.id === p.id)) ordered.push(p)
  }
  app.pages = ordered.length ? ordered : app.pages

  if (config.modules.booking && !app.pages.some((p) => p.type === 'booking')) {
    app.pages.push({
      id: 'book',
      type: 'booking',
      title: config.locale === 'es' ? 'Reservar' : 'Book',
      sections: config.locale === 'es' ? ['Servicio', 'Horario', 'Confirmar'] : ['Service', 'Time', 'Confirm'],
    })
  }

  return app
}

export function refreshPreviewFromFiles(buildId: string, ctx: BuildContext): GeneratedApp {
  return getPreviewModel(buildId, ctx)
}

export function getAvailablePreviewRoutes(buildId: string, ctx: BuildContext): string[] {
  return getPreviewModel(buildId, ctx).pages.map((p) => p.id)
}

export function getCurrentPreviewPage(buildId: string, ctx: BuildContext, route: string): StudioPage | undefined {
  const app = getPreviewModel(buildId, ctx)
  return app.pages.find((p) => p.id === route) ?? app.pages[0]
}

export function inspectAppConfig(buildId: string): AppConfigModel | null {
  const f = readFile(buildId, 'src/config/appConfig.ts')
  return f ? parseAppConfig(f.content) : null
}
