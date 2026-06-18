import type {
  ChangeArea,
  ChangeStatus,
  GeneratedApp,
  StudioChange,
  StudioIntent,
  StudioProposal,
} from '../../types/studio'
import type { BuildContext } from './types'
import type { NormalizedIntent } from './intentNormalizer'
import { buildAppCopy, withCopy } from './appCopy'
import {
  addPage,
  cloneApp,
  enableModule,
  hasPage,
  pushDataModel,
  updateHomePage,
} from './appStateUtils'

const EXIST_BLUE = '#0A84FF'

function uid(): string {
  return crypto.randomUUID()
}

function change(
  label: string,
  area: ChangeArea,
  status: ChangeStatus = 'applied',
  extra?: Partial<StudioChange>,
): StudioChange {
  return { id: uid(), label, area, status, ...extra }
}

function understandingFor(intent: StudioIntent, ctx: BuildContext, lang: 'es' | 'en'): string {
  const es: Partial<Record<StudioIntent, string>> = {
    generate_mvp: `Genero el MVP de ${ctx.buildName} según tu idea y configuración.`,
    generate_phase_two: 'Agrego funciones de fase 2: admin, settings y analytics.',
    change_primary_button_color: 'Cambio el color del botón principal a azul EXIST.',
    improve_design: 'Mejoro el diseño con estilo premium.',
    improve_current_page_professionally:
      'Voy a mejorar la página actual para que se vea más profesional: hero, copy, CTA, cards, espaciado y jerarquía visual.',
    improve_screen_design: 'Puliré el diseño de esa pantalla con un estilo profesional.',
    change_design_variant: 'Aplicaré un estilo visual distinto al que tenés ahora.',
    add_auth: 'Agrego login y módulo de autenticación.',
    add_dashboard: 'Agrego panel de usuario.',
    add_admin: 'Agrego panel de administración.',
    add_payments: 'Agrego flujo de pagos y checkout.',
    add_mercado_pago: 'Configuro pagos con Mercado Pago.',
    add_stripe: 'Configuro pagos con Stripe.',
    add_database: 'Habilito base de datos y tablas base.',
    add_provider_profiles: 'Agrego perfiles de proveedores.',
    add_listings: 'Agrego página de listados.',
    add_search: 'Habilito búsqueda y filtros.',
    add_reviews: 'Agrego reseñas y moderación.',
    add_favorites: 'Agrego favoritos guardados.',
    add_booking: 'Agrego flujo de reservas y turnos.',
    add_product_catalog: 'Agrego catálogo de productos.',
    add_cart: 'Habilito carrito.',
    add_checkout: 'Agrego checkout.',
    add_orders: 'Agrego gestión de pedidos.',
    add_inventory: 'Habilito inventario.',
    add_pricing: 'Agrego página de precios.',
    fix_error: 'Limpio errores del preview.',
    blocking_launch: 'Reviso qué falta para lanzar según el estado actual.',
    prepare_launch: 'Preparo checklist de lanzamiento y deploy.',
    change_accent_color: 'Cambio el color del botón principal.',
    change_background_color: 'Cambio el color de fondo de la app.',
    seed_waitlist_email: 'Agrego el email a la waitlist del preview.',
    seed_test_user_email: 'Registro el email como usuario de prueba.',
    set_admin_email: 'Guardo el email como contacto de admin.',
  }
  const en: Partial<Record<StudioIntent, string>> = {
    generate_mvp: `Generate the MVP for ${ctx.buildName} from your idea and setup.`,
    generate_phase_two: 'Add Phase 2: admin, settings, and analytics.',
    change_primary_button_color: 'Change the primary CTA color to EXIST blue.',
    improve_design: 'Upgrade to premium design styling.',
    improve_current_page_professionally:
      "I'll improve the current page to look more professional: hero, copy, CTA, cards, spacing, and visual hierarchy.",
    improve_screen_design: 'Polish that screen with a professional layout.',
    change_design_variant: 'I will apply a visibly different visual style.',
    add_auth: 'Add login and authentication.',
    add_dashboard: 'Add user dashboard.',
    add_admin: 'Add admin panel.',
    add_payments: 'Add payments and checkout flow.',
    add_mercado_pago: 'Set up Mercado Pago payments.',
    add_stripe: 'Set up Stripe payments.',
    add_database: 'Enable database and core tables.',
    add_provider_profiles: 'Add provider profiles.',
    add_listings: 'Add listings page.',
    add_search: 'Enable search and filters.',
    add_reviews: 'Add reviews and moderation.',
    add_favorites: 'Add saved favorites.',
    add_booking: 'Add booking and appointments flow.',
    add_product_catalog: 'Add product catalog.',
    add_cart: 'Enable shopping cart.',
    add_checkout: 'Add checkout page.',
    add_orders: 'Add orders management.',
    add_inventory: 'Enable inventory tracking.',
    add_pricing: 'Add pricing page.',
    fix_error: 'Clear preview errors.',
    blocking_launch: 'Review launch blockers from current app state.',
    prepare_launch: 'Prepare launch and deploy checklist.',
    change_accent_color: 'Change the primary CTA color.',
    change_background_color: 'Change the app background color.',
    seed_waitlist_email: 'Add the email to the waitlist preview.',
    seed_test_user_email: 'Register the email as a test user.',
    set_admin_email: 'Save the email as admin contact.',
  }
  return (lang === 'es' ? es[intent] : en[intent]) ?? (lang === 'es' ? 'Aplico cambios al preview.' : 'Apply changes to the preview.')
}

export function proposeFromIntent(
  intent: StudioIntent,
  command: string,
  ctx: BuildContext,
  language: 'es' | 'en',
  params?: NormalizedIntent['params'],
): StudioProposal | null {
  if (intent === 'unknown') return null

  const proposedChanges: string[] = []
  const impact: StudioProposal['impact'] = {}
  const changes: StudioChange[] = []
  let requiresConfirmation = false
  let canAutoApply = false
  let readOnly = false

  const addImpact = (area: ChangeArea, item: string) => {
    impact[area] = [...(impact[area] ?? []), item]
  }

  switch (intent) {
    case 'generate_mvp':
      proposedChanges.push(
        language === 'es' ? 'Landing con copy de tu idea' : 'Landing with idea-specific copy',
        language === 'es' ? 'Páginas core según tipo de producto' : 'Core pages for product type',
        language === 'es' ? 'Módulos del wizard aplicados' : 'Wizard modules applied',
      )
      addImpact('UI', language === 'es' ? 'Home, reservas/login/dashboard' : 'Home, booking/login/dashboard')
      addImpact('Data', language === 'es' ? 'Modelo de datos inicial' : 'Initial data model')
      changes.push(change(language === 'es' ? 'Generar MVP del producto' : 'Generate product MVP', 'UI'))
      canAutoApply = true
      break
    case 'generate_phase_two':
      proposedChanges.push(language === 'es' ? 'Admin y settings' : 'Admin and settings')
      changes.push(change(language === 'es' ? 'Agregar fase 2' : 'Add Phase 2', 'Admin'))
      requiresConfirmation = true
      break
    case 'change_primary_button_color':
    case 'change_accent_color': {
      const color = params?.accentColor ?? EXIST_BLUE
      proposedChanges.push(
        language === 'es' ? `CTA principal en ${color}` : `Primary CTA in ${color}`,
      )
      changes.push(change(
        language === 'es' ? `Color de acento → ${color}` : `Accent color → ${color}`,
        'UI',
        'applied',
        { relatedPage: 'home' },
      ))
      canAutoApply = true
      break
    }
    case 'change_background_color': {
      const color = params?.backgroundColor ?? '#34C759'
      proposedChanges.push(
        language === 'es' ? `Fondo de la app en ${color}` : `App background in ${color}`,
      )
      changes.push(change(
        language === 'es' ? `Color de fondo → ${color}` : `Background color → ${color}`,
        'UI',
        'applied',
        { relatedPage: 'home' },
      ))
      canAutoApply = true
      break
    }
    case 'improve_screen_design': {
      const screen = params?.screen ?? 'home'
      const screenLabel =
        language === 'es'
          ? ({ login: 'login', home: 'inicio', checkout: 'checkout', admin: 'admin', dashboard: 'panel', booking: 'reservas', pricing: 'precios' }[screen] ?? screen)
          : screen
      proposedChanges.push(
        language === 'es'
          ? `Diseño premium en ${screenLabel}`
          : `Premium layout on ${screenLabel}`,
        language === 'es' ? 'Tipografía y espaciado más cuidados' : 'Refined typography and spacing',
        language === 'es' ? 'Formularios y tarjetas más claros' : 'Clearer forms and cards',
      )
      changes.push(change(
        language === 'es' ? `Diseño premium — ${screenLabel}` : `Premium design — ${screenLabel}`,
        'UI',
        'applied',
        { relatedPage: screen === 'home' ? 'home' : screen },
      ))
      canAutoApply = true
      break
    }
    case 'improve_design':
      proposedChanges.push(language === 'es' ? 'Estilo premium' : 'Premium style')
      changes.push(change(language === 'es' ? 'Mejorar diseño' : 'Improve design', 'UI'))
      canAutoApply = true
      break
    case 'improve_current_page_professionally': {
      const screen = params?.screen ?? 'home'
      proposedChanges.push(
        language === 'es' ? 'Hero y copy más específicos' : 'More specific hero and copy',
        language === 'es' ? 'CTA y secciones del producto' : 'CTA and product sections',
        language === 'es' ? 'Cards, espaciado y jerarquía visual' : 'Cards, spacing, and visual hierarchy',
      )
      changes.push(
        change(language === 'es' ? 'Mejoré el hero de la landing' : 'Improved landing hero', 'UI', 'applied', {
          relatedPage: screen === 'home' ? 'home' : screen,
        }),
        change(language === 'es' ? 'Reescribí el headline principal' : 'Rewrote primary headline', 'UI', 'applied', {
          relatedPage: screen === 'home' ? 'home' : screen,
        }),
        change(language === 'es' ? 'Actualicé la jerarquía del CTA' : 'Updated CTA hierarchy', 'UI', 'applied', {
          relatedPage: screen === 'home' ? 'home' : screen,
        }),
      )
      canAutoApply = true
      break
    }
    case 'add_auth':
      proposedChanges.push(language === 'es' ? 'Login + auth' : 'Login + auth')
      addImpact('Auth', 'Supabase')
      addImpact('Environment', 'Supabase keys')
      changes.push(
        change(language === 'es' ? 'Agregar login' : 'Add login page', 'Auth', 'applied', { relatedPage: 'login' }),
        change(language === 'es' ? 'Variables Supabase' : 'Supabase env vars', 'Environment', 'needs_setup'),
      )
      requiresConfirmation = true
      break
    case 'add_mercado_pago':
    case 'add_stripe':
    case 'add_payments':
      proposedChanges.push(language === 'es' ? 'Pagos + checkout' : 'Payments + checkout')
      addImpact('Payments', intent === 'add_mercado_pago' ? 'Mercado Pago' : intent === 'add_stripe' ? 'Stripe' : 'Payments')
      addImpact('External', language === 'es' ? 'Cuenta de proveedor' : 'Provider account')
      changes.push(
        change(language === 'es' ? 'Flujo de checkout' : 'Checkout flow', 'Payments', 'needs_setup', { relatedPage: 'checkout' }),
        change(language === 'es' ? 'Variables de pago' : 'Payment env vars', 'Environment', 'external_required'),
      )
      requiresConfirmation = true
      break
    case 'add_admin':
      changes.push(change(language === 'es' ? 'Panel admin' : 'Admin panel', 'Admin', 'applied', { relatedPage: 'admin' }))
      requiresConfirmation = true
      break
    case 'add_dashboard':
      changes.push(change(language === 'es' ? 'Dashboard' : 'Dashboard', 'UI', 'applied', { relatedPage: 'dashboard' }))
      canAutoApply = true
      break
    case 'add_database':
      changes.push(change(language === 'es' ? 'Base de datos' : 'Database', 'Data', 'needs_setup'))
      requiresConfirmation = true
      break
    case 'add_listings':
    case 'add_provider_profiles':
      changes.push(change(language === 'es' ? 'Listados / proveedores' : 'Listings / providers', 'UI'))
      requiresConfirmation = true
      break
    case 'add_search':
      changes.push(change(language === 'es' ? 'Búsqueda' : 'Search', 'UI'))
      canAutoApply = true
      break
    case 'add_reviews':
      changes.push(change(language === 'es' ? 'Reseñas' : 'Reviews', 'UI'))
      requiresConfirmation = true
      break
    case 'add_favorites':
      changes.push(change(language === 'es' ? 'Favoritos' : 'Favorites', 'UI'))
      requiresConfirmation = true
      break
    case 'add_booking':
      changes.push(change(language === 'es' ? 'Reservas / turnos' : 'Booking / appointments', 'UI', 'applied', { relatedPage: 'book' }))
      requiresConfirmation = true
      break
    case 'add_product_catalog':
      changes.push(change(language === 'es' ? 'Catálogo' : 'Catalog', 'UI', 'applied', { relatedPage: 'products' }))
      requiresConfirmation = true
      break
    case 'add_cart':
      changes.push(change(language === 'es' ? 'Carrito' : 'Cart', 'UI'))
      requiresConfirmation = true
      break
    case 'add_checkout':
      changes.push(change('Checkout', 'UI', 'applied', { relatedPage: 'checkout' }))
      requiresConfirmation = true
      break
    case 'add_orders':
    case 'add_inventory':
      changes.push(change(language === 'es' ? 'Pedidos / inventario' : 'Orders / inventory', 'Admin'))
      requiresConfirmation = true
      break
    case 'add_pricing':
      changes.push(change(language === 'es' ? 'Precios' : 'Pricing', 'UI', 'applied', { relatedPage: 'pricing' }))
      canAutoApply = true
      break
    case 'fix_error':
      changes.push(change(language === 'es' ? 'Corregir errores' : 'Fix errors', 'UI'))
      canAutoApply = true
      break
    case 'blocking_launch':
      readOnly = true
      canAutoApply = true
      requiresConfirmation = false
      break
    case 'prepare_launch':
      changes.push(change(language === 'es' ? 'Checklist de lanzamiento' : 'Launch checklist', 'Launch'))
      requiresConfirmation = true
      break
    case 'seed_waitlist_email':
      proposedChanges.push(language === 'es' ? 'Waitlist + email' : 'Waitlist + email')
      changes.push(change(language === 'es' ? 'Email en waitlist' : 'Email on waitlist', 'Data', 'applied', { relatedPage: 'waitlist' }))
      canAutoApply = true
      break
    case 'seed_test_user_email':
      proposedChanges.push(language === 'es' ? 'Usuario de prueba' : 'Test user')
      changes.push(change(language === 'es' ? 'Usuario de prueba agregado' : 'Test user added', 'Data'))
      canAutoApply = true
      break
    case 'set_admin_email':
      proposedChanges.push(language === 'es' ? 'Email de admin guardado' : 'Admin email saved')
      changes.push(change(language === 'es' ? 'Contacto admin configurado' : 'Admin contact configured', 'Admin'))
      canAutoApply = true
      break
    default:
      return null
  }

  return {
    understanding: understandingFor(intent, ctx, language),
    proposedChanges,
    impact,
    changes,
    requiresConfirmation,
    canAutoApply,
    command,
    intent,
    language,
    readOnly,
    accentColor: params?.accentColor,
    contactEmail: params?.email,
  }
}

export function applyWizardModules(app: GeneratedApp, ctx: BuildContext): GeneratedApp {
  let next = cloneApp(app)
  const mods = ctx.modules ?? []
  const has = (label: string) => mods.some((m) => m.toLowerCase().includes(label.toLowerCase()))

  if (has('auth')) {
    next = enableModule(next, 'auth', { provider: 'email' })
    next = addPage(next, {
      id: 'login',
      type: 'login',
      title: next.copy.locale === 'es' ? 'Ingresar' : 'Login',
      sections: next.copy.locale === 'es' ? ['Email', 'Contraseña'] : ['Email', 'Password'],
    })
    next = pushDataModel(next, 'users')
  }
  if (has('payment')) {
    next = enableModule(next, 'payments', { provider: 'stripe' })
    next = addPage(next, { id: 'pricing', type: 'pricing', title: next.copy.locale === 'es' ? 'Precios' : 'Pricing', sections: ['Plans'] })
    next = addPage(next, { id: 'checkout', type: 'checkout', title: 'Checkout', sections: ['Pay'] })
    next = pushDataModel(next, 'orders')
  }
  if (has('admin')) {
    next = enableModule(next, 'admin', {})
    next = addPage(next, { id: 'admin', type: 'admin', title: 'Admin', sections: ['Users', 'Settings'] })
  }
  if (has('analytics')) next = enableModule(next, 'analytics', {})
  if (has('search')) next = enableModule(next, 'search', {})
  if (has('review')) {
    next = enableModule(next, 'reviews', {})
    next = pushDataModel(next, 'reviews')
  }
  if (has('notification')) next = enableModule(next, 'email', {})
  if (has('book') || has('reserv') || ctx.productType === 'booking') {
    next = addPage(next, {
      id: 'book',
      type: 'booking',
      title: next.copy.locale === 'es' ? 'Reservar turno' : 'Book appointment',
      sections: next.copy.locale === 'es' ? ['Servicio', 'Horario', 'Confirmar'] : ['Service', 'Time', 'Confirm'],
    })
    if (!next.dataModel.includes('appointments')) next = pushDataModel(next, 'appointments')
  }
  return next
}

export function generateContextualMvp(app: GeneratedApp, ctx: BuildContext): GeneratedApp {
  const template = app.productType
  const copy = buildAppCopy(ctx, template)
  let next = withCopy(
    { ...cloneApp(app), theme: { ...app.theme, style: 'premium' }, productType: template },
    copy,
  )

  const homeSections =
    template === 'booking'
      ? copy.locale === 'es'
        ? ['Hero con agenda', 'Cómo funciona', 'Reservar turno', 'Para el dueño del negocio']
        : ['Hero with scheduling', 'How it works', 'Book appointment', 'For business owners']
      : copy.locale === 'es'
        ? ['Propuesta de valor', 'Cómo funciona', 'CTA principal']
        : ['Value proposition', 'How it works', 'Primary CTA']

  if (hasPage(next, 'home')) {
    next = updateHomePage(next, { title: copy.locale === 'es' ? 'Inicio' : 'Home', sections: homeSections })
  } else {
    next = addPage(next, { id: 'home', type: 'landing', title: copy.locale === 'es' ? 'Inicio' : 'Home', sections: homeSections })
  }

  switch (template) {
    case 'booking':
      next = enableModule(next, 'auth', { provider: 'email' })
      next = addPage(next, {
        id: 'book',
        type: 'booking',
        title: copy.locale === 'es' ? 'Reservar turno' : 'Book appointment',
        sections: copy.locale === 'es' ? ['Elegir servicio', 'Elegir horario', 'Confirmar'] : ['Pick service', 'Pick time', 'Confirm'],
      })
      next = addPage(next, {
        id: 'dashboard',
        type: 'dashboard',
        title: copy.locale === 'es' ? 'Agenda del día' : "Today's schedule",
        sections: copy.locale === 'es' ? ['Turnos hoy', 'Disponibilidad', 'Clientes'] : ['Appointments', 'Availability', 'Clients'],
      })
      next = addPage(next, {
        id: 'login',
        type: 'login',
        title: copy.locale === 'es' ? 'Ingresar' : 'Login',
        sections: ['Email'],
      })
      next.dataModel = ['users', 'appointments', 'services', 'availability']
      break
    case 'marketplace':
    case 'directory':
      next = enableModule(next, 'search', {})
      next = addPage(next, { id: 'listings', type: 'listings', title: copy.locale === 'es' ? 'Listados' : 'Listings', sections: ['Search', 'Cards'] })
      next = addPage(next, { id: 'login', type: 'login', title: 'Login', sections: ['Sign in'] })
      next.dataModel = ['users', 'listings', 'categories']
      break
    case 'ecommerce':
      next = enableModule(next, 'cart', {})
      next = addPage(next, { id: 'products', type: 'products', title: copy.locale === 'es' ? 'Productos' : 'Products', sections: ['Catalog'] })
      next = addPage(next, { id: 'checkout', type: 'checkout', title: 'Checkout', sections: ['Cart', 'Pay'] })
      next.dataModel = ['users', 'products', 'orders']
      break
    case 'landing':
      next = addPage(next, { id: 'waitlist', type: 'waitlist', title: copy.locale === 'es' ? 'Lista de espera' : 'Waitlist', sections: ['Signup'] })
      next.dataModel = ['waitlist_signups']
      break
    case 'community':
      next = enableModule(next, 'auth', { provider: 'email' })
      next = addPage(next, { id: 'dashboard', type: 'dashboard', title: copy.locale === 'es' ? 'Comunidad' : 'Community', sections: ['Feed', 'Members'] })
      next.dataModel = ['users', 'posts', 'memberships']
      break
    case 'job-board':
      next = enableModule(next, 'search', {})
      next = addPage(next, { id: 'listings', type: 'listings', title: copy.locale === 'es' ? 'Empleos' : 'Jobs', sections: ['Filters', 'Roles'] })
      next.dataModel = ['users', 'jobs', 'applications']
      break
    case 'dashboard':
      next = addPage(next, { id: 'dashboard', type: 'dashboard', title: copy.locale === 'es' ? 'Panel' : 'Dashboard', sections: ['KPIs', 'Actions'] })
      next.dataModel = ['users', 'metrics', 'settings']
      break
    default:
      next = enableModule(next, 'auth', { provider: 'email' })
      next = addPage(next, { id: 'login', type: 'login', title: 'Login', sections: ['Sign in'] })
      next = addPage(next, { id: 'dashboard', type: 'dashboard', title: 'Dashboard', sections: ['Overview'] })
      next = addPage(next, { id: 'pricing', type: 'pricing', title: copy.locale === 'es' ? 'Precios' : 'Pricing', sections: ['Plans'] })
      next.dataModel = ['users', 'subscriptions', 'settings']
  }

  return applyWizardModules(next, ctx)
}

function generatePhase2(app: GeneratedApp): GeneratedApp {
  let next = enableModule(app, 'admin', {})
  next = addPage(next, { id: 'admin', type: 'admin', title: 'Admin', sections: ['Users', 'Analytics'] })
  next = addPage(next, { id: 'settings', type: 'settings', title: 'Settings', sections: ['Profile', 'Billing'] })
  next = enableModule(next, 'analytics', {})
  return pushDataModel(next, 'events')
}

export function applyIntent(
  intent: StudioIntent,
  app: GeneratedApp,
  ctx: BuildContext,
  params?: NormalizedIntent['params'],
): GeneratedApp {
  let next = cloneApp(app)
  const email = params?.email

  switch (intent) {
    case 'generate_mvp':
      return generateContextualMvp(next, ctx)
    case 'generate_phase_two':
      return generatePhase2(next)
    case 'change_primary_button_color':
    case 'change_accent_color':
      return { ...next, theme: { ...next.theme, accentColor: params?.accentColor ?? EXIST_BLUE } }
    case 'change_background_color':
      return { ...next, theme: { ...next.theme, backgroundColor: params?.backgroundColor ?? '#34C759' } }
    case 'improve_screen_design':
      return { ...next, theme: { ...next.theme, style: 'premium' } }
    case 'improve_design':
      return { ...next, theme: { ...next.theme, style: 'premium' } }
    case 'improve_current_page_professionally':
      return { ...next, theme: { ...next.theme, style: 'premium' } }
    case 'add_auth':
      next = enableModule(next, 'auth', { provider: 'email' })
      next = addPage(next, {
        id: 'login',
        type: 'login',
        title: next.copy.locale === 'es' ? 'Ingresar' : 'Login',
        sections: next.copy.locale === 'es' ? ['Email', 'Contraseña'] : ['Email', 'Password'],
      })
      return pushDataModel(next, 'users')
    case 'add_dashboard':
      return addPage(next, {
        id: 'dashboard',
        type: 'dashboard',
        title: next.copy.locale === 'es' ? 'Panel' : 'Dashboard',
        sections: next.copy.locale === 'es' ? ['Resumen', 'Actividad'] : ['Overview', 'Activity'],
      })
    case 'add_admin':
      next = enableModule(next, 'admin', {})
      return addPage(next, { id: 'admin', type: 'admin', title: 'Admin', sections: ['Users', 'Settings'] })
    case 'add_mercado_pago':
      next = enableModule(next, 'payments', { provider: 'mercadopago' })
      next = addPage(next, { id: 'pricing', type: 'pricing', title: next.copy.locale === 'es' ? 'Precios' : 'Pricing', sections: ['Plans'] })
      next = addPage(next, { id: 'checkout', type: 'checkout', title: 'Checkout', sections: ['Pay'] })
      return pushDataModel(next, 'orders')
    case 'add_stripe':
      next = enableModule(next, 'payments', { provider: 'stripe' })
      next = addPage(next, { id: 'pricing', type: 'pricing', title: 'Pricing', sections: ['Plans'] })
      next = addPage(next, { id: 'checkout', type: 'checkout', title: 'Checkout', sections: ['Pay'] })
      return pushDataModel(next, 'orders')
    case 'add_payments':
      next = enableModule(next, 'payments', { provider: 'stripe' })
      next = addPage(next, { id: 'pricing', type: 'pricing', title: 'Pricing', sections: ['Plans'] })
      next = addPage(next, { id: 'checkout', type: 'checkout', title: 'Checkout', sections: ['Pay'] })
      return pushDataModel(next, 'orders')
    case 'add_database':
      next = enableModule(next, 'database', {})
      return pushDataModel(next, 'settings')
    case 'add_provider_profiles':
      return addPage(next, {
        id: 'providers',
        type: 'listings',
        title: next.copy.locale === 'es' ? 'Proveedores' : 'Providers',
        sections: next.copy.locale === 'es' ? ['Perfiles', 'Detalle'] : ['Profiles', 'Detail'],
      })
    case 'add_listings':
      return addPage(next, { id: 'listings', type: 'listings', title: next.copy.locale === 'es' ? 'Listados' : 'Listings', sections: ['Grid'] })
    case 'add_search':
      return enableModule(next, 'search', {})
    case 'add_reviews':
      next = enableModule(next, 'reviews', {})
      return pushDataModel(next, 'reviews')
    case 'add_favorites':
      return updateHomePage(next, {
        sections: [...(next.pages.find((p) => p.id === 'home')?.sections ?? []), next.copy.locale === 'es' ? 'Favoritos' : 'Favorites'],
      })
    case 'add_booking':
      return addPage(next, {
        id: 'book',
        type: 'booking',
        title: next.copy.locale === 'es' ? 'Reservar' : 'Book',
        sections: next.copy.locale === 'es' ? ['Servicio', 'Horario', 'Confirmar'] : ['Service', 'Time', 'Confirm'],
      })
    case 'add_product_catalog':
      return addPage(next, { id: 'products', type: 'products', title: next.copy.locale === 'es' ? 'Productos' : 'Products', sections: ['Catalog'] })
    case 'add_cart':
      return enableModule(next, 'cart', {})
    case 'add_checkout':
      return addPage(next, { id: 'checkout', type: 'checkout', title: 'Checkout', sections: ['Pay'] })
    case 'add_orders':
      next = enableModule(next, 'inventory', {})
      return pushDataModel(next, 'orders')
    case 'add_inventory':
      return enableModule(next, 'inventory', {})
    case 'add_pricing':
      return addPage(next, { id: 'pricing', type: 'pricing', title: next.copy.locale === 'es' ? 'Precios' : 'Pricing', sections: ['Tiers'] })
    case 'fix_error':
      return { ...next, errors: [] }
    case 'prepare_launch':
      return enableModule(next, 'deploy', {})
    case 'seed_waitlist_email':
      next = addPage(next, {
        id: 'waitlist',
        type: 'waitlist',
        title: next.copy.locale === 'es' ? 'Lista de espera' : 'Waitlist',
        sections: email ? [`${email}`] : ['Signup'],
      })
      next = pushDataModel(next, 'waitlist_signups')
      if (email) {
        next = { ...next, copy: { ...next.copy, stackNote: `Waitlist seed: ${email}` } }
      }
      return next
    case 'seed_test_user_email':
      next = pushDataModel(next, 'users')
      if (email) {
        next = { ...next, copy: { ...next.copy, stackNote: `Test user: ${email}` } }
      }
      return next
    case 'set_admin_email':
      next = enableModule(next, 'admin', {})
      if (!hasPage(next, 'admin')) {
        next = addPage(next, { id: 'admin', type: 'admin', title: 'Admin', sections: ['Users', 'Settings'] })
      }
      if (email) {
        next = { ...next, copy: { ...next.copy, stackNote: `Admin email: ${email}` } }
      }
      return next
    case 'blocking_launch':
      return next
    default:
      return next
  }
}
