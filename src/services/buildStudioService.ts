import type { Build } from '../types/build'
import type {
  ChangeArea,
  ChangeStatus,
  ExternalSetupItem,
  GeneratedApp,
  LaunchReadinessItem,
  StudioChange,
  StudioEnvVar,
  StudioProductBrief,
  StudioProposal,
  StudioState,
  StudioTemplate,
  StudioVersion,
} from '../types/studio'
import { defaultCopyForTemplate, buildAppCopy } from './buildStudio/appCopy'
import { applyIntent, applyWizardModules, proposeFromIntent } from './buildStudio/intentEngine'
import { normalizeStudioIntent, type NormalizedIntent } from './buildStudio/intentNormalizer'
import { buildContextFromBuild, mapProductType, type BuildContext } from './buildStudio/types'
import { initBuildEngine, updateStudioFromProject, restoreProjectVersion } from './buildEngine/buildEngine'
import { defaultGitHubConnection, normalizeGitHubConnection } from './github/githubAuthService'
import { STUDIO_CAPABILITIES } from '../lib/studioConfig'
import { migrateSourceControlStatus } from '../types/github'
import { createEmptyChatThread, normalizeStudioChats } from '../lib/studioChatThreads'
import { getOrCreateProductBrief, type ProductBrief } from './builderCore/productBrain'

export type { BuildContext } from './buildStudio/types'
export { buildContextFromBuild } from './buildStudio/types'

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

export function createDefaultApp(template: StudioTemplate, buildName: string): GeneratedApp {
  return {
    productType: template,
    theme: { style: 'default', mode: 'dark', accentColor: EXIST_BLUE },
    copy: defaultCopyForTemplate(template, buildName),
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

/** @deprecated Use buildContextFromBuild */
export function interpretBuildCommand(command: string, ctx: BuildContext): string {
  const { intent, language } = normalizeStudioIntent(command)
  const proposal = proposeFromIntent(intent, command, ctx, language)
  return proposal?.understanding ?? command
}

export function proposeChanges(
  command: string,
  ctx: BuildContext,
  _app: GeneratedApp,
  normalized?: NormalizedIntent,
): StudioProposal | null {
  const n = normalized ?? normalizeStudioIntent(command)
  if (n.intent === 'unknown') return null
  return proposeFromIntent(n.intent, command, ctx, n.language, n.params)
}

export { classifyMessage } from './buildStudio/messageClassifier'
export { buildAgentResponse, ignoreAckResponse } from './buildStudio/chatResponses'

export { unsupportedIntentMessage, noMutationMessage } from './buildStudio/intentNormalizer'
export { appStateEquals } from './buildStudio/appStateUtils'

export function applyChanges(proposal: StudioProposal, app: GeneratedApp, ctx: BuildContext): GeneratedApp {
  return applyIntent(proposal.intent, app, ctx, {
    accentColor: proposal.accentColor,
    email: proposal.contactEmail,
  })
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
  const homeBefore = before.pages.find((p) => p.id === 'home')
  const homeAfter = after.pages.find((p) => p.id === 'home')
  if (homeBefore && homeAfter && JSON.stringify(homeBefore.sections) !== JSON.stringify(homeAfter.sections)) {
    changes.push(change(
      after.copy.locale === 'es' ? 'Actualizada landing con secciones del MVP' : 'Updated MVP landing sections',
      'UI',
      'applied',
      { relatedPage: 'home' },
    ))
  }
  if (before.copy.headline !== after.copy.headline) {
    changes.push(change(
      after.copy.locale === 'es' ? 'Headline del producto actualizado' : 'Updated product headline',
      'UI',
      'applied',
      { relatedPage: 'home' },
    ))
  }
  return changes
}

export function augmentChangesWithSetup(
  before: GeneratedApp,
  after: GeneratedApp,
  changes: StudioChange[],
): StudioChange[] {
  const locale = after.copy?.locale ?? 'en'
  const extra: StudioChange[] = [...changes]
  const beforeEnv = generateEnvVars(before)
  const afterEnv = generateEnvVars(after)
  for (const v of afterEnv) {
    if (!beforeEnv.some((b) => b.id === v.id)) {
      extra.push(change(
        locale === 'es' ? `Variables ${v.name}` : `Added ${v.name}`,
        'Environment',
        'needs_setup',
      ))
    }
  }
  const beforeExt = generateExternalRequirements(before)
  const afterExt = generateExternalRequirements(after)
  for (const e of afterExt) {
    if (!beforeExt.some((b) => b.id === e.id)) {
      extra.push(change(
        locale === 'es' ? `Configuración externa: ${e.name}` : `External setup: ${e.name}`,
        'External',
        'external_required',
      ))
    }
  }
  return extra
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

export function restoreVersion(state: StudioState, versionId: string, buildId?: string, ctx?: BuildContext): StudioState {
  const version = state.versions.find((v) => v.id === versionId)
  if (!version) return state

  let appState = version.appState
  if (buildId && ctx && version.fileSnapshotId) {
    const restored = restoreProjectVersion(buildId, versionId, ctx)
    if (restored) appState = restored
  }

  const externalSetup = mergeExternalSetup(state.externalSetup, generateExternalRequirements(appState))
  const envVars = mergeEnvVars(state.envVars, generateEnvVars(appState))
  const launchReadiness = calculateLaunchReadiness(appState, envVars, externalSetup)
  return {
    ...state,
    activeVersionId: versionId,
    appState,
    lastChanges: version.changes,
    externalSetup,
    envVars,
    launchReadiness,
    previewRoute: appState.pages[0]?.id ?? 'home',
    status: 'ready',
  }
}

function mergeEnvVars(previous: StudioEnvVar[], next: StudioEnvVar[]): StudioEnvVar[] {
  const byId = new Map(previous.map((v) => [v.id, v]))
  return next.map((v) => {
    const old = byId.get(v.id)
    if (!old?.value) return v
    return { ...v, value: old.value, status: old.status }
  })
}

function mergeExternalSetup(previous: ExternalSetupItem[], next: ExternalSetupItem[]): ExternalSetupItem[] {
  const byId = new Map(previous.map((e) => [e.id, e]))
  return next.map((e) => {
    const old = byId.get(e.id)
    return old?.status === 'done' ? { ...e, status: 'done' as const } : e
  })
}

export function generateExternalRequirements(app: GeneratedApp): ExternalSetupItem[] {
  const items: ExternalSetupItem[] = []

  if (app.modules.auth.enabled || app.modules.database.enabled || app.dataModel.length > 0) {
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
    if (isMp) {
      items.push({
        id: 'mp-webhook',
        name: 'Mercado Pago webhook',
        whyNeeded: 'Mercado Pago needs a webhook URL to confirm payments.',
        status: 'missing',
        canExistDoIt: 'partially',
        instructions: 'Configure webhook endpoint in Mercado Pago → point to your API route.',
        provider: 'Mercado Pago',
      })
      items.push({
        id: 'mp-verify',
        name: 'Payment account verification',
        whyNeeded: 'Mercado Pago must verify your business before live charges.',
        status: 'missing',
        canExistDoIt: 'no',
        instructions: 'Complete identity and business verification in Mercado Pago dashboard.',
        provider: 'Mercado Pago',
      })
    } else {
      items.push({
        id: 'stripe-webhook',
        name: 'Stripe webhook',
        whyNeeded: 'Stripe needs a webhook endpoint to confirm payments.',
        status: 'missing',
        canExistDoIt: 'partially',
        instructions: 'Stripe Dashboard → Developers → Webhooks → add endpoint.',
        provider: 'Stripe',
      })
    }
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

  if (app.modules.auth.enabled || app.modules.database.enabled || app.dataModel.length > 0) {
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
    if (isMp) {
      vars.push({
        id: 'mp-token',
        name: 'MERCADOPAGO_ACCESS_TOKEN',
        provider: 'mercadopago',
        required: true,
        status: 'missing',
        explanation: 'Mercado Pago uses this token to create secure payments.',
        whereToGet: 'Mercado Pago → Tus integraciones → Credenciales',
      })
      vars.push({
        id: 'mp-public',
        name: 'MERCADOPAGO_PUBLIC_KEY',
        provider: 'mercadopago',
        required: true,
        status: 'missing',
        explanation: 'Public key used in the checkout UI.',
        whereToGet: 'Mercado Pago → Credenciales → Public key',
      })
      vars.push({
        id: 'mp-webhook-secret',
        name: 'MERCADOPAGO_WEBHOOK_SECRET',
        provider: 'mercadopago',
        required: true,
        status: 'missing',
        explanation: 'Validates webhook events from Mercado Pago.',
        whereToGet: 'Mercado Pago → Webhooks → signing secret',
      })
    } else {
      vars.push({
        id: 'stripe-secret',
        name: 'STRIPE_SECRET_KEY',
        provider: 'stripe',
        required: true,
        status: 'missing',
        explanation: 'Stripe uses this key so your app can create secure payments.',
        whereToGet: 'Stripe Dashboard → Developers → API keys → Secret key',
      })
      vars.push({
        id: 'stripe-webhook',
        name: 'STRIPE_WEBHOOK_SECRET',
        provider: 'stripe',
        required: true,
        status: 'missing',
        explanation: 'Validates webhook events from Stripe.',
        whereToGet: 'Stripe Dashboard → Developers → Webhooks → signing secret',
      })
    }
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

function syncStudioWithFiles(build: Build, state: StudioState): StudioState {
  initBuildEngine(build)
  const ctx = buildContextFromBuild(build)
  const fromFiles = updateStudioFromProject(build.id, ctx)
  if (fromFiles.appState.pages.length === 0) return state
  const envVars = state.envVars.length ? state.envVars : generateEnvVars(fromFiles.appState)
  const externalSetup = state.externalSetup.length ? state.externalSetup : generateExternalRequirements(fromFiles.appState)
  return {
    ...state,
    appState: fromFiles.appState,
    previewRoute: state.previewRoute || fromFiles.previewRoute,
    envVars,
    externalSetup,
    launchReadiness: calculateLaunchReadiness(fromFiles.appState, envVars, externalSetup),
  }
}

function studioLocale(build: Build): 'es' | 'en' {
  const lang = buildContextFromBuild(build).language
  return lang?.toLowerCase().startsWith('span') ? 'es' : 'en'
}

function productBriefToStudio(brief: ProductBrief): StudioProductBrief {
  return { ...brief }
}

function ensureStudioProductBrief(build: Build, partial?: StudioProductBrief): StudioProductBrief {
  if (partial?.productName && partial.mvpScreens?.length) return partial
  return productBriefToStudio(getOrCreateProductBrief(build))
}

function finalizeStudioState(build: Build, state: Partial<StudioState> & Pick<StudioState, 'template' | 'appState' | 'versions' | 'activeVersionId'>): StudioState {
  const locale = studioLocale(build)
  const withBrief: Partial<StudioState> = {
    ...state,
    productBrief: ensureStudioProductBrief(build, state.productBrief),
    previewContext: state.previewContext ?? { status: 'idle' },
    conversationMemory: state.conversationMemory ?? {},
  }
  const synced = syncStudioWithFiles(build, withBrief as StudioState)
  return normalizeStudioChats(synced, locale)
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
    const ctx = buildContextFromBuild(build)
    const appState = ensureAppCopy(partial.appState, ctx, template)
    const migrated = {
      template,
      appState,
      versions: partial.versions.map((v, i) => ({
        ...v,
        number: v.number ?? partial.versions!.length - i,
        appState: v.appState ?? appState,
        changes: v.changes ?? [],
        launchReadinessScore: v.launchReadinessScore ?? 0,
        externalBlockers: v.externalBlockers ?? [],
        syncedToGitHub: v.syncedToGitHub ?? false,
      })),
      activeVersionId: partial.activeVersionId ?? partial.versions[0].id,
      messages: partial.messages ?? [],
      status: partial.status ?? 'ready',
      activityLog: partial.activityLog ?? [],
      buildActivities: partial.buildActivities ?? [],
      activeBuildActivityId: partial.activeBuildActivityId,
      externalSetup: partial.externalSetup ?? generateExternalRequirements(appState),
      envVars: partial.envVars ?? generateEnvVars(appState),
      launchReadiness: partial.launchReadiness ?? calculateLaunchReadiness(
        appState,
        partial.envVars ?? generateEnvVars(appState),
        partial.externalSetup ?? generateExternalRequirements(appState),
      ),
      ...normalizeGitHubStudioState(partial),
      previewRoute: partial.previewRoute ?? 'home',
      deviceMode: partial.deviceMode ?? 'desktop',
      drawerTab: partial.drawerTab ?? 'changes',
      lastChanges: partial.lastChanges ?? [],
      chatThreads: partial.chatThreads,
      activeChatId: partial.activeChatId,
      pendingProposal: partial.pendingProposal,
    }
    return finalizeStudioState(build, migrated)
  }

  const ctx = buildContextFromBuild(build)
  const locale = studioLocale(build)
  let appState = createDefaultApp(template, buildName)
  appState = { ...appState, copy: buildAppCopy(ctx, template) }
  appState = applyWizardModules(appState, ctx)
  const version = createVersion('Initialize studio', appState, [change('Initialized app', 'UI')], buildName, 1)
  const initialThread = createEmptyChatThread(locale)
  return finalizeStudioState(build, {
    template,
    appState,
    versions: [version],
    activeVersionId: version.id,
    messages: [],
    chatThreads: [initialThread],
    activeChatId: initialThread.id,
    status: 'ready',
    activityLog: [],
    buildActivities: [],
    externalSetup: generateExternalRequirements(appState),
    envVars: generateEnvVars(appState),
    launchReadiness: calculateLaunchReadiness(
      appState,
      generateEnvVars(appState),
      generateExternalRequirements(appState),
    ),
    gitSync: defaultGitSync(),
    buildMode: 'unset',
    githubConnection: defaultGitHubConnection(),
    previewRoute: 'home',
    deviceMode: 'desktop',
    drawerTab: 'changes',
    lastChanges: [],
  })
}

function ensureAppCopy(app: GeneratedApp, ctx: BuildContext, template: StudioTemplate): GeneratedApp {
  if (app.copy?.headline) return app
  return { ...app, copy: buildAppCopy(ctx, template) }
}

function normalizeGitHubStudioState(partial: Partial<StudioState>): {
  githubConnection: import('../types/github').GitHubConnection
  gitSync: import('../types/studio').StudioGitSync
  repoConnection: import('../types/github').StudioRepoConnection | undefined
  buildMode: import('../types/github').StudioBuildMode
} {
  const hadMock = Boolean(partial.githubConnection?.isMock && partial.githubConnection.connected)
  const githubConnection = normalizeGitHubConnection(partial.githubConnection)
  let gitSync = normalizeGitSync(partial.gitSync ?? defaultGitSync())

  if (STUDIO_CAPABILITIES.realGitHub && hadMock) {
    gitSync = {
      status: 'no_github_connected',
      openPrs: [],
      unsyncedVersionIds: gitSync.unsyncedVersionIds ?? [],
      isMock: true,
    }
    return {
      githubConnection,
      gitSync,
      repoConnection: undefined,
      buildMode: 'unset',
    }
  }

  return {
    githubConnection,
    gitSync,
    repoConnection: partial.repoConnection,
    buildMode: partial.buildMode ?? 'unset',
  }
}

export function normalizeGitSync(gitSync: import('../types/studio').StudioGitSync): import('../types/studio').StudioGitSync {
  return {
    ...gitSync,
    status: migrateSourceControlStatus(gitSync.status) as import('../types/studio').GitSyncStatus,
    openPrs: gitSync.openPrs ?? [],
    unsyncedVersionIds: gitSync.unsyncedVersionIds ?? [],
    isMock: gitSync.isMock ?? true,
  }
}

export function defaultGitSync(): import('../types/studio').StudioGitSync {
  return {
    status: 'no_github_connected',
    openPrs: [],
    unsyncedVersionIds: [],
    isMock: true,
  }
}

export function getPreviewSlug(buildName: string): string {
  return buildName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'app'
}
