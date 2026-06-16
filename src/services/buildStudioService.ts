import type { Build } from '../types/build'
import type {
  ChangeArea,
  ChangeStatus,
  ExternalSetupItem,
  GeneratedApp,
  LaunchReadinessItem,
  StudioChange,
  StudioEnvVar,
  StudioPage,
  StudioProposal,
  StudioState,
  StudioTemplate,
  StudioVersion,
} from '../types/studio'

const EXIST_BLUE = '#0A84FF'

function uid(): string {
  return crypto.randomUUID()
}

function norm(cmd: string): string {
  return cmd.trim().toLowerCase()
}

function hasPage(app: GeneratedApp, id: string): boolean {
  return app.pages.some((p) => p.id === id)
}

function addPage(app: GeneratedApp, page: StudioPage): GeneratedApp {
  if (hasPage(app, page.id)) return app
  return { ...app, pages: [...app.pages, page] }
}

function enableModule<K extends keyof GeneratedApp['modules']>(
  app: GeneratedApp,
  key: K,
  patch: Partial<GeneratedApp['modules'][K]>,
): GeneratedApp {
  return {
    ...app,
    modules: {
      ...app.modules,
      [key]: { ...app.modules[key], enabled: true, ...patch },
    },
  }
}

function change(
  label: string,
  area: ChangeArea,
  status: ChangeStatus = 'applied',
  extra?: Partial<StudioChange>,
): StudioChange {
  return { id: uid(), label, area, status, ...extra }
}

export function createDefaultApp(template: StudioTemplate, _buildName: string): GeneratedApp {
  return {
    productType: template,
    theme: { style: 'default', mode: 'dark', accentColor: EXIST_BLUE },
    pages: [
      {
        id: 'home',
        type: 'landing',
        title: 'Home',
        sections: ['Hero', 'Value props', 'CTA'],
      },
    ],
    modules: {
      auth: { enabled: false },
      payments: { enabled: false, provider: null },
      admin: { enabled: false },
      reviews: { enabled: false },
      search: { enabled: false },
      cart: { enabled: false },
      inventory: { enabled: false },
      database: { enabled: false },
      deploy: { enabled: false },
      github: { enabled: false },
      analytics: { enabled: false },
      email: { enabled: false },
    },
    dataModel: ['users'],
    errors: [],
  }
}

export function appToBlocks(app: GeneratedApp, buildName: string): import('../types/studio').StudioBlock[] {
  const { theme, pages } = app
  const blocks: import('../types/studio').StudioBlock[] = [
    {
      id: uid(),
      type: 'nav',
      title: buildName,
      subtitle: pages.map((p) => p.title).join(' · '),
    },
  ]

  const home = pages.find((p) => p.id === 'home')
  if (home) {
    blocks.push({
      id: uid(),
      type: 'hero',
      title: buildName,
      subtitle: home.sections.join(' · '),
      cta: 'Get started',
      accentColor: theme.accentColor,
    })
  }

  if (app.modules.auth.enabled && pages.some((p) => p.type === 'login')) {
    blocks.push({
      id: uid(),
      type: 'auth',
      title: 'Sign in',
      subtitle: app.modules.auth.provider === 'google' ? 'Google + Email' : 'Email + password',
      items: ['Create account', 'Secure session'],
    })
  }

  if (pages.some((p) => p.type === 'dashboard')) {
    blocks.push({
      id: uid(),
      type: 'dashboard',
      title: 'Dashboard',
      items: ['Overview', 'Activity', 'Quick actions'],
    })
  }

  if (app.modules.payments.enabled || pages.some((p) => p.type === 'pricing' || p.type === 'checkout')) {
    blocks.push({
      id: uid(),
      type: 'pricing',
      title: 'Pricing',
      items: ['Free tier', 'Pro plan', 'Enterprise'],
      cta: 'Choose plan',
    })
  }

  if (pages.some((p) => p.type === 'listings' || p.type === 'products')) {
    blocks.push({
      id: uid(),
      type: pages.some((p) => p.type === 'products') ? 'products' : 'listings',
      title: pages.find((p) => p.type === 'products' || p.type === 'listings')?.title ?? 'Listings',
      items: app.modules.search.enabled
        ? ['Search & filters', 'Cards grid', 'Categories']
        : ['Cards grid', 'Categories'],
    })
  }

  if (app.modules.cart.enabled) {
    blocks.push({ id: uid(), type: 'checkout', title: 'Cart & Checkout', items: ['Cart', 'Payment', 'Confirmation'] })
  }

  if (app.modules.reviews.enabled) {
    blocks.push({ id: uid(), type: 'reviews', title: 'Reviews', items: ['Star ratings', 'Written reviews', 'Moderation'] })
  }

  if (app.modules.admin.enabled) {
    blocks.push({
      id: uid(),
      type: 'admin',
      title: 'Admin',
      items: ['Users', 'Content', 'Settings', 'Moderation'],
    })
  }

  blocks.push({ id: uid(), type: 'footer', title: buildName, subtitle: `© 2026 · ${theme.mode} · ${theme.style}` })
  return blocks
}

export interface BuildContext {
  buildName: string
  originalIdea: string
  productType?: string
}

export function interpretBuildCommand(command: string, ctx: BuildContext): string {
  const c = norm(command)
  if (c.includes('mvp')) return `Generate initial MVP for ${ctx.buildName}`
  if (c.includes('phase 2')) return 'Add Phase 2 features beyond MVP'
  if (c.includes('blocking launch')) return 'Diagnose launch blockers'
  if (c.includes('blue') || c.includes('button')) return 'Update primary CTA styling'
  if (c.includes('premium') || c.includes('design')) return 'Improve visual design quality'
  if (c.includes('auth') || c.includes('login')) return 'Add authentication flow'
  if (c.includes('payment') || c.includes('stripe') || c.includes('mercado')) return 'Add payments infrastructure'
  if (c.includes('review')) return 'Add reviews module'
  if (c.includes('catalog') || c.includes('product')) return 'Add product catalog'
  if (c.includes('cart') || c.includes('checkout')) return 'Add shopping cart and checkout'
  return command
}

export function proposeChanges(
  command: string,
  ctx: BuildContext,
  _app: GeneratedApp,
): StudioProposal {
  const c = norm(command)
  const proposedChanges: string[] = []
  const impact: StudioProposal['impact'] = {}
  const changes: StudioChange[] = []
  let requiresConfirmation = false
  let canAutoApply = false

  const addImpact = (area: ChangeArea, item: string) => {
    impact[area] = [...(impact[area] ?? []), item]
  }

  if (c.includes('mvp') || c === 'generate mvp' || c.includes('create mvp')) {
    proposedChanges.push('Create core pages for product type', 'Enable essential modules', 'Set up data model')
    addImpact('UI', 'Landing, login, dashboard pages')
    addImpact('Data', 'Users, settings tables')
    changes.push(change('Generate MVP pages', 'UI'), change('Initialize data model', 'Data'))
    requiresConfirmation = true
  } else if (c.includes('phase 2')) {
    proposedChanges.push('Add advanced modules', 'Expand admin capabilities', 'Add analytics hooks')
    addImpact('UI', 'Settings, billing pages')
    addImpact('Admin', 'Advanced controls')
    changes.push(change('Add Phase 2 modules', 'UI'), change('Extend admin panel', 'Admin'))
    requiresConfirmation = true
  } else if (c.includes('blue') || (c.includes('button') && c.includes('blue')) || c.includes('cta')) {
    proposedChanges.push('Update primary CTA to EXIST blue accent')
    addImpact('UI', 'Hero CTA button')
    changes.push(change('Set accent color to #0A84FF', 'UI', 'applied', { relatedPage: 'home' }))
    canAutoApply = true
  } else if (c.includes('light mode') || c.includes('light background')) {
    proposedChanges.push('Switch preview to light mode')
    addImpact('UI', 'Global theme')
    changes.push(change('Enable light mode theme', 'UI'))
    canAutoApply = true
  } else if (c.includes('premium') || c.includes('improve design') || c.includes('linear')) {
    proposedChanges.push('Apply premium typography and spacing', 'Refine hero layout', 'Polish card components')
    addImpact('UI', 'Global design system')
    changes.push(change('Upgrade to premium style', 'UI'))
    canAutoApply = true
  } else if (c.includes('auth') || c.includes('login') || c.includes('google')) {
    proposedChanges.push('Add login page', 'Enable auth module', 'Add user table to data model')
    addImpact('Auth', 'Email + OAuth sign-in')
    addImpact('UI', 'Login page')
    addImpact('Data', 'Users table')
    changes.push(
      change('Add login page', 'UI', 'applied', { relatedPage: 'login' }),
      change('Enable auth module', 'Auth'),
      change('Add users to data model', 'Data'),
    )
    requiresConfirmation = true
  } else if (c.includes('payment') || c.includes('stripe') || c.includes('mercado') || c.includes('checkout')) {
    proposedChanges.push('Add pricing/checkout pages', 'Enable payments module', 'Add payment env requirements')
    addImpact('Payments', c.includes('mercado') ? 'Mercado Pago' : 'Stripe')
    addImpact('UI', 'Pricing + checkout')
    addImpact('Environment', 'API keys required')
    addImpact('External', 'Payment provider account')
    changes.push(
      change('Add checkout flow', 'UI', 'needs_setup', { relatedPage: 'checkout' }),
      change('Enable payments module', 'Payments', 'needs_setup'),
      change('Add STRIPE_SECRET_KEY or MP token', 'Environment', 'external_required'),
    )
    requiresConfirmation = true
  } else if (c.includes('admin')) {
    proposedChanges.push('Add admin panel page', 'Enable admin module')
    addImpact('Admin', 'User & content management')
    addImpact('UI', 'Admin page')
    changes.push(change('Add admin panel', 'Admin'), change('Add admin page', 'UI', 'applied', { relatedPage: 'admin' }))
    requiresConfirmation = true
  } else if (c.includes('dashboard')) {
    proposedChanges.push('Add user dashboard page')
    addImpact('UI', 'Dashboard with widgets')
    changes.push(change('Add dashboard page', 'UI', 'applied', { relatedPage: 'dashboard' }))
    canAutoApply = true
  } else if (c.includes('pricing')) {
    proposedChanges.push('Add pricing page')
    addImpact('UI', 'Pricing tiers')
    changes.push(change('Add pricing page', 'UI', 'applied', { relatedPage: 'pricing' }))
    canAutoApply = true
  } else if (c.includes('landing')) {
    proposedChanges.push('Enhance landing page sections')
    addImpact('UI', 'Hero, features, CTA')
    changes.push(change('Expand landing page', 'UI', 'applied', { relatedPage: 'home' }))
    canAutoApply = true
  } else if (c.includes('review')) {
    proposedChanges.push('Add reviews module', 'Show ratings on listings', 'Add moderation in admin')
    addImpact('UI', 'Reviews section')
    addImpact('Data', 'Reviews table')
    addImpact('Admin', 'Review moderation')
    changes.push(
      change('Enable reviews module', 'UI'),
      change('Add reviews table', 'Data'),
      change('Add review moderation', 'Admin', 'needs_setup'),
    )
    requiresConfirmation = true
  } else if (c.includes('listing') || c.includes('provider')) {
    proposedChanges.push('Add listings/providers page', 'Enable search if needed')
    addImpact('UI', 'Listings grid')
    addImpact('Data', 'Providers table')
    changes.push(change('Add listings page', 'UI'), change('Add providers data model', 'Data'))
    requiresConfirmation = true
  } else if (c.includes('search') || c.includes('filter')) {
    proposedChanges.push('Enable search & filters module')
    addImpact('UI', 'Search bar + filters')
    changes.push(change('Enable search module', 'UI'))
    canAutoApply = true
  } else if (c.includes('catalog') || c.includes('product')) {
    proposedChanges.push('Add product catalog page')
    addImpact('UI', 'Product grid + detail')
    addImpact('Data', 'Products table')
    changes.push(change('Add product catalog', 'UI'), change('Add products table', 'Data'))
    requiresConfirmation = true
  } else if (c.includes('cart')) {
    proposedChanges.push('Enable cart module')
    addImpact('UI', 'Cart sidebar')
    changes.push(change('Enable cart module', 'UI'))
    requiresConfirmation = true
  } else if (c.includes('order') || c.includes('inventory')) {
    proposedChanges.push('Add orders management', 'Enable inventory tracking')
    addImpact('Admin', 'Orders & inventory')
    addImpact('Data', 'Orders table')
    changes.push(change('Add orders admin', 'Admin'), change('Add orders table', 'Data'))
    requiresConfirmation = true
  } else if (c.includes('database')) {
    proposedChanges.push('Enable database module', 'Expand data model')
    addImpact('Data', 'Core tables')
    addImpact('Environment', 'Supabase connection')
    changes.push(change('Enable database', 'Data', 'needs_setup'), change('Add Supabase env vars', 'Environment', 'external_required'))
    requiresConfirmation = true
  } else if (c.includes('environment') || c.includes('env var')) {
    proposedChanges.push('Scan required environment variables')
    addImpact('Environment', 'Provider keys')
    changes.push(change('List required env vars', 'Environment', 'needs_setup'))
    canAutoApply = true
  } else if (c.includes('github') || c.includes('connect github')) {
    proposedChanges.push('Prepare GitHub sync flow')
    addImpact('External', 'GitHub repo connection')
    changes.push(change('Enable GitHub sync prep', 'External', 'external_required'))
    requiresConfirmation = true
  } else if (c.includes('deploy') || c.includes('launch')) {
    proposedChanges.push('Generate deploy checklist', 'Update launch readiness')
    addImpact('Launch', 'Deploy prerequisites')
    addImpact('External', 'Vercel + domain')
    changes.push(change('Add deploy checklist', 'Launch'), change('Track Vercel setup', 'External', 'external_required'))
    requiresConfirmation = true
  } else if (c.includes('blocking launch') || c.includes('blocker')) {
    proposedChanges.push('Run launch readiness diagnosis')
    addImpact('Launch', 'Blockers report')
    changes.push(change('Diagnose launch blockers', 'Launch'))
    canAutoApply = true
  } else if (c.includes('fix') && c.includes('error')) {
    proposedChanges.push('Clear preview errors', 'Validate app state')
    addImpact('UI', 'Error states')
    changes.push(change('Fix preview errors', 'UI'))
    canAutoApply = true
  } else if (c.includes('waitlist')) {
    proposedChanges.push('Add waitlist page')
    addImpact('UI', 'Waitlist signup')
    changes.push(change('Add waitlist page', 'UI', 'applied', { relatedPage: 'waitlist' }))
    canAutoApply = true
  } else {
    proposedChanges.push('Add to execution plan', 'Partial UI update where possible')
    addImpact('Launch', 'Tracked as planned work')
    changes.push(change(`Planned: ${command.slice(0, 80)}`, 'Launch', 'planned'))
    requiresConfirmation = true
  }

  const understanding = interpretBuildCommand(command, ctx)

  return {
    understanding,
    proposedChanges,
    impact,
    changes,
    requiresConfirmation,
    canAutoApply,
    command,
  }
}

export function applyChanges(proposal: StudioProposal, app: GeneratedApp, buildName: string): GeneratedApp {
  let next = { ...app, pages: [...app.pages], dataModel: [...app.dataModel], errors: [] as string[] }
  const c = norm(proposal.command)

  if (c.includes('mvp')) {
    next = generateMvp(next, buildName)
  }
  if (c.includes('phase 2')) {
    next = generatePhase2(next)
  }
  if (c.includes('blue') || (c.includes('button') && !c.includes('add'))) {
    next = { ...next, theme: { ...next.theme, accentColor: EXIST_BLUE } }
  }
  if (c.includes('light mode') || c.includes('light background')) {
    next = { ...next, theme: { ...next.theme, mode: 'light' } }
  }
  if (c.includes('premium') || c.includes('improve design') || c.includes('linear')) {
    next = { ...next, theme: { ...next.theme, style: 'premium' } }
  }
  if (c.includes('auth') || c.includes('login') || c.includes('google')) {
    next = enableModule(next, 'auth', { provider: c.includes('google') ? 'google' : 'email' })
    next = addPage(next, { id: 'login', type: 'login', title: 'Login', sections: ['Sign in form', 'OAuth'] })
    if (!next.dataModel.includes('users')) next.dataModel.push('users')
  }
  if (c.includes('dashboard')) {
    next = addPage(next, { id: 'dashboard', type: 'dashboard', title: 'Dashboard', sections: ['Stats', 'Activity', 'Actions'] })
  }
  if (c.includes('admin')) {
    next = enableModule(next, 'admin', {})
    next = addPage(next, { id: 'admin', type: 'admin', title: 'Admin', sections: ['Users', 'Content', 'Settings'] })
  }
  if (c.includes('pricing') && !c.includes('payment')) {
    next = addPage(next, { id: 'pricing', type: 'pricing', title: 'Pricing', sections: ['Tiers', 'Features', 'CTA'] })
  }
  if (c.includes('payment') || c.includes('stripe') || c.includes('mercado') || c.includes('checkout')) {
    const provider = c.includes('mercado') ? 'mercadopago' : 'stripe'
    next = enableModule(next, 'payments', { provider })
    next = addPage(next, { id: 'pricing', type: 'pricing', title: 'Pricing', sections: ['Plans'] })
    next = addPage(next, { id: 'checkout', type: 'checkout', title: 'Checkout', sections: ['Cart', 'Payment', 'Confirm'] })
    if (!next.dataModel.includes('orders')) next.dataModel.push('orders')
  }
  if (c.includes('landing')) {
    const home = next.pages.find((p) => p.id === 'home')
    if (home) {
      next.pages = next.pages.map((p) =>
        p.id === 'home' ? { ...p, sections: ['Hero', 'Features', 'Social proof', 'CTA'] } : p,
      )
    }
  }
  if (c.includes('review')) {
    next = enableModule(next, 'reviews', {})
    if (!next.dataModel.includes('reviews')) next.dataModel.push('reviews')
    const listings = next.pages.find((p) => p.type === 'listings')
    if (listings) {
      next.pages = next.pages.map((p) =>
        p.id === listings.id ? { ...p, sections: [...p.sections, 'Reviews'] } : p,
      )
    }
  }
  if (c.includes('listing') || c.includes('provider')) {
    next = addPage(next, {
      id: 'listings',
      type: 'listings',
      title: c.includes('provider') ? 'Providers' : 'Listings',
      sections: ['Grid', 'Filters', 'Detail'],
    })
    if (!next.dataModel.includes('providers')) next.dataModel.push('providers')
  }
  if (c.includes('search') || c.includes('filter')) {
    next = enableModule(next, 'search', {})
  }
  if (c.includes('catalog') || c.includes('product')) {
    next = addPage(next, { id: 'products', type: 'products', title: 'Products', sections: ['Catalog', 'Detail'] })
    if (!next.dataModel.includes('products')) next.dataModel.push('products')
  }
  if (c.includes('cart')) {
    next = enableModule(next, 'cart', {})
  }
  if (c.includes('order') || c.includes('inventory')) {
    next = enableModule(next, 'inventory', {})
    if (!next.dataModel.includes('orders')) next.dataModel.push('orders')
  }
  if (c.includes('database')) {
    next = enableModule(next, 'database', {})
    if (!next.dataModel.includes('settings')) next.dataModel.push('settings')
  }
  if (c.includes('github')) {
    next = enableModule(next, 'github', {})
  }
  if (c.includes('deploy')) {
    next = enableModule(next, 'deploy', {})
  }
  if (c.includes('waitlist')) {
    next = addPage(next, { id: 'waitlist', type: 'waitlist', title: 'Waitlist', sections: ['Signup form'] })
  }
  if (c.includes('fix') && c.includes('error')) {
    next = { ...next, errors: [] }
  }

  return next
}

function generateMvp(app: GeneratedApp, _buildName: string): GeneratedApp {
  let next: GeneratedApp = { ...app, theme: { ...app.theme, style: 'premium' } }
  const type = app.productType

  next = addPage(next, {
    id: 'home',
    type: 'landing',
    title: 'Home',
    sections: ['Hero', 'Value props', 'How it works', 'CTA'],
  })

  if (type === 'saas' || type === 'ai-tool') {
    next = enableModule(next, 'auth', { provider: 'email' })
    next = addPage(next, { id: 'login', type: 'login', title: 'Login', sections: ['Sign in'] })
    next = addPage(next, { id: 'dashboard', type: 'dashboard', title: 'Dashboard', sections: ['Overview'] })
    next = addPage(next, { id: 'pricing', type: 'pricing', title: 'Pricing', sections: ['Plans'] })
    next.dataModel = ['users', 'subscriptions', 'settings']
  } else if (type === 'marketplace' || type === 'directory') {
    next = enableModule(next, 'search', {})
    next = addPage(next, { id: 'listings', type: 'listings', title: 'Listings', sections: ['Search', 'Cards'] })
    next = addPage(next, { id: 'login', type: 'login', title: 'Login', sections: ['Sign in'] })
    next.dataModel = ['users', 'listings', 'categories']
  } else if (type === 'ecommerce') {
    next = enableModule(next, 'cart', {})
    next = addPage(next, { id: 'products', type: 'products', title: 'Products', sections: ['Catalog'] })
    next = addPage(next, { id: 'checkout', type: 'checkout', title: 'Checkout', sections: ['Cart', 'Pay'] })
    next.dataModel = ['users', 'products', 'orders']
  }

  return next
}

function generatePhase2(app: GeneratedApp): GeneratedApp {
  let next = enableModule(app, 'admin', {})
  next = addPage(next, { id: 'admin', type: 'admin', title: 'Admin', sections: ['Users', 'Analytics'] })
  next = addPage(next, { id: 'settings', type: 'settings', title: 'Settings', sections: ['Profile', 'Billing'] })
  next = enableModule(next, 'analytics', {})
  if (!next.dataModel.includes('events')) next = { ...next, dataModel: [...next.dataModel, 'events'] }
  return next
}

export function generateChangesSummary(before: GeneratedApp, after: GeneratedApp): StudioChange[] {
  const changes: StudioChange[] = []
  if (before.theme.accentColor !== after.theme.accentColor) {
    changes.push(change(`Accent color → ${after.theme.accentColor}`, 'UI'))
  }
  if (before.theme.mode !== after.theme.mode) {
    changes.push(change(`Theme mode → ${after.theme.mode}`, 'UI'))
  }
  if (before.theme.style !== after.theme.style) {
    changes.push(change(`Design style → ${after.theme.style}`, 'UI'))
  }
  const newPages = after.pages.filter((p) => !before.pages.some((b) => b.id === p.id))
  for (const p of newPages) {
    changes.push(change(`Added ${p.title} page`, 'UI', 'applied', { relatedPage: p.id }))
  }
  const moduleKeys = Object.keys(after.modules) as (keyof GeneratedApp['modules'])[]
  for (const key of moduleKeys) {
    if (!before.modules[key].enabled && after.modules[key].enabled) {
      changes.push(change(`Enabled ${key} module`, key === 'auth' ? 'Auth' : key === 'payments' ? 'Payments' : 'UI', 'applied', { relatedModule: key }))
    }
  }
  const newTables = after.dataModel.filter((t) => !before.dataModel.includes(t))
  for (const t of newTables) {
    changes.push(change(`Added ${t} table`, 'Data'))
  }
  return changes.length ? changes : [change('Updated app state', 'UI')]
}

export function createVersion(
  command: string,
  appState: GeneratedApp,
  changes: StudioChange[],
  buildName: string,
  versionNumber: number,
): StudioVersion {
  const readiness = calculateLaunchReadiness(appState, [], [])
  const blockers = readiness.filter((r) => !r.done && r.blocker).map((r) => r.blocker!)
  return {
    id: uid(),
    number: versionNumber,
    title: command.slice(0, 60),
    command,
    summary: changes.map((c) => c.label).join(' · '),
    blocks: appToBlocks(appState, buildName),
    appState,
    changes,
    launchReadinessScore: Math.round((readiness.filter((r) => r.done).length / readiness.length) * 100),
    externalBlockers: blockers,
    createdAt: new Date().toISOString(),
    syncedToGitHub: false,
  }
}

export function restoreVersion(state: StudioState, versionId: string): StudioState {
  const version = state.versions.find((v) => v.id === versionId)
  if (!version) return state
  return {
    ...state,
    activeVersionId: versionId,
    appState: version.appState,
    lastChanges: version.changes,
    previewRoute: version.appState.pages[0]?.id ?? 'home',
    status: 'ready',
  }
}

export function generateExternalRequirements(app: GeneratedApp): ExternalSetupItem[] {
  const items: ExternalSetupItem[] = []

  if (app.modules.database.enabled || app.dataModel.length > 1) {
    items.push({
      id: 'supabase',
      name: 'Supabase project',
      whyNeeded: 'Your database stores users, products, orders, and settings.',
      status: 'missing',
      canExistDoIt: 'partially',
      instructions: 'Create a project at supabase.com → copy URL and anon key → paste in Environment.',
      provider: 'Supabase',
    })
  }
  if (app.modules.payments.enabled) {
    const isMp = app.modules.payments.provider === 'mercadopago'
    items.push({
      id: isMp ? 'mercadopago' : 'stripe',
      name: isMp ? 'Mercado Pago account' : 'Stripe account',
      whyNeeded: 'Payments need a verified provider account and API keys.',
      status: 'missing',
      canExistDoIt: 'no',
      instructions: isMp
        ? 'Create Mercado Pago developer account → get access token → configure webhook.'
        : 'Create Stripe account → verify business → get secret key → set up webhook endpoint.',
      provider: isMp ? 'Mercado Pago' : 'Stripe',
    })
  }
  if (app.modules.deploy.enabled) {
    items.push({
      id: 'vercel',
      name: 'Vercel deployment',
      whyNeeded: 'Publish your app to the internet with a real URL.',
      status: 'missing',
      canExistDoIt: 'partially',
      instructions: 'Connect Vercel → import GitHub repo → add env vars → deploy.',
      provider: 'Vercel',
    })
    items.push({
      id: 'domain',
      name: 'Custom domain',
      whyNeeded: 'A professional URL for your launch.',
      status: 'missing',
      canExistDoIt: 'no',
      instructions: 'Buy domain → point DNS to Vercel → verify SSL.',
      provider: 'Domain provider',
    })
  }
  if (app.modules.email.enabled) {
    items.push({
      id: 'resend',
      name: 'Resend email',
      whyNeeded: 'Send transactional emails (welcome, receipts, notifications).',
      status: 'missing',
      canExistDoIt: 'no',
      instructions: 'Create Resend account → verify sender domain → add API key.',
      provider: 'Resend',
    })
  }
  if (app.productType === 'marketplace') {
    items.push({
      id: 'terms',
      name: 'Provider terms & policies',
      whyNeeded: 'Marketplaces need clear rules for providers and dispute handling.',
      status: 'missing',
      canExistDoIt: 'partially',
      instructions: 'Draft terms of service, refund policy, and review guidelines.',
      provider: 'Legal',
    })
  }
  if (app.modules.github.enabled) {
    items.push({
      id: 'github',
      name: 'GitHub repository',
      whyNeeded: 'Real software lives in Git — EXIST syncs your versions to code.',
      status: 'missing',
      canExistDoIt: 'partially',
      instructions: 'Connect existing repo or let EXIST create one → sync versions as PRs.',
      provider: 'GitHub',
    })
  }

  return items
}

export function generateEnvVars(app: GeneratedApp): StudioEnvVar[] {
  const vars: StudioEnvVar[] = []

  if (app.modules.database.enabled || app.dataModel.length > 0) {
    vars.push({
      id: 'supabase-url',
      name: 'NEXT_PUBLIC_SUPABASE_URL',
      provider: 'supabase',
      required: true,
      status: 'missing',
      explanation: 'Your app uses this URL to connect to the Supabase database.',
      whereToGet: 'Supabase Dashboard → Project Settings → API → Project URL',
    })
    vars.push({
      id: 'supabase-key',
      name: 'NEXT_PUBLIC_SUPABASE_ANON_KEY',
      provider: 'supabase',
      required: true,
      status: 'missing',
      explanation: 'Public key that lets your app talk to Supabase safely.',
      whereToGet: 'Supabase Dashboard → Project Settings → API → anon public key',
    })
  }
  if (app.modules.payments.enabled) {
    const isMp = app.modules.payments.provider === 'mercadopago'
    vars.push({
      id: isMp ? 'mp-token' : 'stripe-secret',
      name: isMp ? 'MERCADOPAGO_ACCESS_TOKEN' : 'STRIPE_SECRET_KEY',
      provider: isMp ? 'mercadopago' : 'stripe',
      required: true,
      status: 'missing',
      explanation: isMp
        ? 'Mercado Pago uses this token to create secure payments.'
        : 'Stripe uses this key so your app can create secure payments.',
      whereToGet: isMp
        ? 'Mercado Pago → Tus integraciones → Credenciales'
        : 'Stripe Dashboard → Developers → API keys → Secret key',
    })
  }
  if (app.modules.email.enabled) {
    vars.push({
      id: 'resend-key',
      name: 'RESEND_API_KEY',
      provider: 'resend',
      required: true,
      status: 'missing',
      explanation: 'Lets your app send welcome emails, receipts, and notifications.',
      whereToGet: 'Resend Dashboard → API Keys → Create',
    })
  }
  if (app.modules.github.enabled) {
    vars.push({
      id: 'github-token',
      name: 'GITHUB_TOKEN',
      provider: 'github',
      required: false,
      status: 'missing',
      explanation: 'Allows EXIST to push commits and create pull requests on your behalf.',
      whereToGet: 'GitHub → Settings → Developer settings → Personal access tokens',
    })
  }
  if (app.modules.deploy.enabled) {
    vars.push({
      id: 'vercel-token',
      name: 'VERCEL_TOKEN',
      provider: 'vercel',
      required: false,
      status: 'missing',
      explanation: 'Connects EXIST to deploy previews and production builds.',
      whereToGet: 'Vercel → Account Settings → Tokens → Create',
    })
  }

  return vars
}

export function calculateLaunchReadiness(
  app: GeneratedApp,
  envVars: StudioEnvVar[],
  external: ExternalSetupItem[],
): LaunchReadinessItem[] {
  const hasPages = app.pages.length >= 2
  const hasAuth = app.modules.auth.enabled
  const hasPayments = app.modules.payments.enabled
  const envComplete = envVars.length === 0 || envVars.filter((v) => v.required).every((v) => v.status === 'added' || v.status === 'connected')
  const externalDone = external.length === 0 || external.every((e) => e.status === 'done')

  return [
    { id: 'ui', label: 'UI complete', done: hasPages, category: 'ui', blocker: hasPages ? undefined : 'Add core pages (MVP)' },
    { id: 'mobile', label: 'Mobile responsive', done: app.theme.style === 'premium', category: 'ui' },
    { id: 'auth', label: 'Auth ready', done: hasAuth, category: 'auth', blocker: hasAuth ? undefined : 'Add auth module' },
    { id: 'data', label: 'Data model ready', done: app.dataModel.length >= 2, category: 'data' },
    { id: 'payments', label: 'Payments configured', done: !hasPayments || envVars.some((v) => v.provider === 'stripe' || v.provider === 'mercadopago') && envComplete, category: 'payments', blocker: hasPayments && !envComplete ? 'Add payment API keys' : undefined },
    { id: 'env', label: 'Env vars added', done: envComplete, category: 'env', blocker: !envComplete ? 'Missing required environment variables' : undefined },
    { id: 'admin', label: 'Admin ready', done: app.modules.admin.enabled, category: 'admin' },
    { id: 'deploy', label: 'Deploy ready', done: app.modules.deploy.enabled && externalDone, category: 'deploy' },
    { id: 'public', label: 'Public page ready', done: hasPages, category: 'public' },
    { id: 'legal', label: 'Legal basics', done: app.productType !== 'marketplace' || external.some((e) => e.id === 'terms' && e.status === 'done'), category: 'legal' },
    { id: 'analytics', label: 'Analytics', done: app.modules.analytics.enabled, category: 'analytics' },
  ]
}

export function getLaunchScore(items: LaunchReadinessItem[]): number {
  if (!items.length) return 0
  return Math.round((items.filter((i) => i.done).length / items.length) * 100)
}

export function getLaunchBlockers(items: LaunchReadinessItem[]): string[] {
  return items.filter((i) => !i.done && i.blocker).map((i) => i.blocker!)
}

export function migrateStudioState(
  partial: Partial<StudioState> | undefined,
  build: Build,
): StudioState {
  const template = (partial?.template ?? mapProductType(build.buildConfig?.productType)) as StudioTemplate
  const buildName = build.name

  if (partial?.versions?.length && !partial.appState) {
    const appState = createDefaultApp(template, buildName)
    const versions = partial.versions.map((v, i) => ({
      ...v,
      number: v.number ?? partial.versions!.length - i,
      appState: v.appState ?? appState,
      changes: v.changes ?? [change('Migrated from legacy studio', 'UI')],
      launchReadinessScore: v.launchReadinessScore ?? 10,
      externalBlockers: v.externalBlockers ?? [],
      syncedToGitHub: v.syncedToGitHub ?? false,
    }))
    return migrateStudioState(
      { ...partial, appState: versions[0]?.appState ?? appState, versions },
      build,
    )
  }

  if (partial?.appState && partial.versions?.length) {
    return {
      template,
      appState: partial.appState,
      versions: partial.versions.map((v, i) => ({
        ...v,
        number: v.number ?? partial.versions!.length - i,
        appState: v.appState ?? partial.appState!,
        changes: v.changes ?? [],
        launchReadinessScore: v.launchReadinessScore ?? 0,
        externalBlockers: v.externalBlockers ?? [],
        syncedToGitHub: v.syncedToGitHub ?? false,
      })),
      activeVersionId: partial.activeVersionId ?? partial.versions[0].id,
      messages: partial.messages ?? [],
      status: partial.status ?? 'ready',
      activityLog: partial.activityLog ?? [],
      externalSetup: partial.externalSetup ?? generateExternalRequirements(partial.appState),
      envVars: partial.envVars ?? generateEnvVars(partial.appState),
      launchReadiness: partial.launchReadiness ?? calculateLaunchReadiness(partial.appState, partial.envVars ?? [], partial.externalSetup ?? []),
      gitSync: partial.gitSync ?? defaultGitSync(),
      previewRoute: partial.previewRoute ?? 'home',
      deviceMode: partial.deviceMode ?? 'desktop',
      drawerTab: partial.drawerTab ?? 'changes',
      lastChanges: partial.lastChanges ?? [],
    }
  }

  const appState = createDefaultApp(template, buildName)
  const version = createVersion('Initialize studio', appState, [change('Initialized app', 'UI')], buildName, 1)
  return {
    template,
    appState,
    versions: [version],
    activeVersionId: version.id,
    messages: [],
    status: 'ready',
    activityLog: [],
    externalSetup: generateExternalRequirements(appState),
    envVars: generateEnvVars(appState),
    launchReadiness: calculateLaunchReadiness(appState, [], []),
    gitSync: defaultGitSync(),
    previewRoute: 'home',
    deviceMode: 'desktop',
    drawerTab: 'changes',
    lastChanges: [],
  }
}

function mapProductType(productType?: string): StudioTemplate {
  switch (productType) {
    case 'marketplace': return 'marketplace'
    case 'ecommerce': return 'ecommerce'
    case 'ai-tool': return 'ai-tool'
    case 'directory': return 'directory'
    default: return 'saas'
  }
}

export function defaultGitSync(): import('../types/studio').StudioGitSync {
  return {
    status: 'no_repo',
    openPrs: [],
    unsyncedVersionIds: [],
    isMock: true,
  }
}

export function getPreviewSlug(buildName: string): string {
  return buildName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'app'
}
