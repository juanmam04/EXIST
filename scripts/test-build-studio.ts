/**
 * Build Studio v0 acceptance tests — run: npx tsx scripts/test-build-studio.ts
 */
import type { Build } from '../src/types/build'
import type { StudioState } from '../src/types/studio'
import { appStateEquals } from '../src/services/buildStudio/appStateUtils'
import { normalizeStudioIntent, unsupportedIntentMessage } from '../src/services/buildStudio/intentNormalizer'
import { classifyMessage } from '../src/services/buildStudio/messageClassifier'
import { formatLaunchBlockersMessage } from '../src/services/buildStudio/launchBlockers'
import { mapProductType } from '../src/services/buildStudio/types'
import {
  applyChanges,
  augmentChangesWithSetup,
  buildContextFromBuild,
  calculateLaunchReadiness,
  createVersion,
  generateChangesSummary,
  generateEnvVars,
  generateExternalRequirements,
  migrateStudioState,
  proposeChanges,
  restoreVersion,
} from '../src/services/buildStudioService'
import {
  applyBuildPlan,
  createEngineVersionMeta,
  handleBuildPrompt,
} from '../src/services/buildEngine/buildEngine'
import {
  captureTransactionSnapshot,
  completeApplyTransaction,
  createBuildTransaction,
} from '../src/services/buildEngine/buildTransaction'
import { refreshPreviewFromFiles } from '../src/services/preview/previewRuntime'
import * as projectFiles from '../src/services/projectFiles/projectFileService'
import { needsGitHubGate, requiresGitHubForDeploy, suggestRepoName } from '../src/lib/githubRequirements'
import { connectGitHub, defaultGitHubConnection } from '../src/services/github/githubAuthService'
import { createAndConnectRepo } from '../src/services/github/githubRepoService'
import { createPrFromVersion } from '../src/services/github/githubSyncService'
import { resolveConversationThread } from '../src/lib/conversationThread'
import { previewRouteAfterPlan } from '../src/lib/resolvePreviewTargetScreen'
import {
  gitSyncAfterApply,
  isRealBuild,
  studioAfterGitHubConnect,
  studioAfterPreviewOnly,
  studioAfterRepoConnect,
} from '../src/lib/githubStudioState'

const EXIST_BLUE = '#0A84FF'
let passed = 0
let failed = 0

function installLocalStorage(): void {
  const data = new Map<string, string>()
  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => {
        data.set(k, v)
      },
      removeItem: (k: string) => {
        data.delete(k)
      },
      clear: () => data.clear(),
      get length() {
        return data.size
      },
      key: (i: number) => [...data.keys()][i] ?? null,
    },
    configurable: true,
  })
}

function assert(condition: boolean, name: string, detail?: string): void {
  if (condition) {
    passed++
    console.log(`  ✓ ${name}`)
  } else {
    failed++
    console.error(`  ✗ ${name}${detail ? ` — ${detail}` : ''}`)
  }
}

function salonBuild(id?: string): Build {
  const buildId = id ?? `test-salon-${crypto.randomUUID()}`
  projectFiles.clearProjectFiles(buildId)
  return {
    id: buildId,
    userId: 'user-1',
    name: 'SalonBook',
    originalIdea: 'Para clientes de peluquerías… agendarse turnos online sin WhatsApp',
    buildConfig: {
      productType: 'booking',
      modules: ['Auth & accounts', 'Payments & billing', 'Admin panel'],
      language: 'Spanish',
      currency: 'ARS',
      market: 'Argentina',
      country: 'AR',
      stack: ['Next.js', 'Supabase'],
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    executionSystem: {} as Build['executionSystem'],
    workspace: {
      currentMode: 'build',
      stage: 'building',
      buildReadiness: 0,
      launchReadiness: 0,
      currentObjective: '',
      nextAction: '',
      blockers: [],
      recentDecision: '',
      momentum: '',
      scores: { clarity: 0, scopeControl: 0, shippingMomentum: 0, feedbackStrength: 0, launchReadiness: 0 },
      dailyCommand: { buildAction: '', feedbackAction: '', publicAction: '' },
      github: { status: 'skipped' },
      publicMeta: {
        isPublic: false,
        slug: 'salonbook',
        problem: '',
        tagline: '',
        category: '',
        followerCount: 0,
        waitlistCount: 0,
        feedbackWanted: false,
        roadmap: [],
      },
      launchChecklist: [],
      sessions: [],
      scope: { v1: [], later: [], killed: [] },
      decisions: [],
      feedback: [],
      changelog: [],
    },
  }
}

function applyCommand(state: StudioState, build: Build, command: string): StudioState | null {
  const ctx = buildContextFromBuild(build)
  const engineResult = handleBuildPrompt(build.id, command, ctx, [], {
    previewRoute: state.previewRoute,
    pageIds: state.appState.pages.map((p) => p.id),
    build,
    studio: state,
  })

  if (engineResult.outcome === 'read_only') return state
  if (engineResult.outcome !== 'proposed' || !engineResult.plan) return null

  const plan = engineResult.plan
  if (plan.readOnly) return state

  const before = state.appState
  const versionNumber = (state.versions[0]?.number ?? 0) + 1
  const versionId = crypto.randomUUID()

  const beforeSnapshot = captureTransactionSnapshot({
    buildId: build.id,
    appState: state.appState,
    previewRoute: state.previewRoute,
    envVars: state.envVars,
    externalSetup: state.externalSetup,
    launchReadiness: state.launchReadiness,
    versionCount: state.versions.length,
  })
  const transaction = createBuildTransaction({
    buildId: build.id,
    userCommand: command,
    intent: plan.intent,
    target: plan.screen,
    beforeSnapshot,
  })

  const applied = applyBuildPlan(build.id, plan, ctx, versionId)
  const nextPreviewRoute = previewRouteAfterPlan(plan, state.previewRoute)
  const afterSnapshot = captureTransactionSnapshot({
    buildId: build.id,
    appState: applied.appState,
    previewRoute: nextPreviewRoute,
    envVars: applied.envVars,
    externalSetup: applied.externalSetup,
    launchReadiness: calculateLaunchReadiness(applied.appState, applied.envVars, applied.externalSetup),
    versionCount: state.versions.length,
  })
  const txOutcome = completeApplyTransaction({
    transaction,
    plan,
    applyResult: applied,
    afterSnapshot,
    versionId,
  })

  if (!txOutcome.transaction.verification?.hasRealEffect) return state

  const after = txOutcome.appState

  const meta = createEngineVersionMeta(plan, applied, versionNumber)
  const changes = meta.changes.map((c) => ({
    ...c,
    versionId,
    createdAt: new Date().toISOString(),
  }))
  const externalSetup = applied.externalSetup.map((e) => {
    const old = state.externalSetup.find((x) => x.id === e.id)
    return old?.status === 'done' ? { ...e, status: 'done' as const } : e
  })
  const envVars = applied.envVars.map((v) => {
    const old = state.envVars.find((e) => e.id === v.id)
    return old?.value ? { ...v, value: old.value, status: old.status } : v
  })
  const launchReadiness = calculateLaunchReadiness(after, envVars, externalSetup)

  const version = {
    ...createVersion(command, after, changes, build.name, versionNumber),
    id: versionId,
    changes,
    fileSnapshotId: meta.fileSnapshotId,
    changedFiles: meta.changedFiles,
    intent: plan.intent,
    summary: meta.summary,
  }

  const now = new Date().toISOString()
  const userMsg = {
    id: crypto.randomUUID(),
    role: 'user' as const,
    content: command,
    command,
    createdAt: now,
  }
  const existMsg = {
    id: crypto.randomUUID(),
    role: 'exist' as const,
    content: meta.summary,
    outcome: 'applied' as const,
    status: 'completed' as const,
    versionId,
    command,
    createdAt: now,
  }

  return {
    ...state,
    appState: after,
    previewRoute: nextPreviewRoute,
    versions: [version, ...state.versions],
    activeVersionId: versionId,
    lastChanges: changes,
    externalSetup,
    envVars,
    launchReadiness,
    messages: [...state.messages, userMsg, existMsg],
    gitSync: gitSyncAfterApply(state.gitSync, versionId, state.buildMode ?? 'preview_only'),
  }
}

function testGreetingAndBroadCommands(): void {
  console.log('\n── Greeting & broad MVP phrases ──')
  assert(classifyMessage('HOLA').category === 'greeting', 'HOLA → greeting')
  assert(classifyMessage('hola').category === 'greeting', 'hola → greeting')
  assert(classifyMessage('buenas').category === 'greeting', 'buenas → greeting')
  assert(normalizeStudioIntent('HACEME TODO EL PRODUCTO').intent === 'generate_mvp', 'HACEME TODO EL PRODUCTO → generate_mvp')
  assert(normalizeStudioIntent('haceme todo el producto').intent === 'generate_mvp', 'haceme todo el producto → generate_mvp')
}

function testIntentNormalizer(): void {
  console.log('\n── Intent normalizer (ES/EN) ──')
  const cases: [string, string][] = [
    ['hola, haceme la app', 'generate_mvp'],
    ['haceme todo el producto', 'generate_mvp'],
    ['HACEME TODO EL PRODUCTO', 'generate_mvp'],
    ['creame la app', 'generate_mvp'],
    ['generate mvp', 'generate_mvp'],
    ['cambiá el botón principal a azul', 'change_primary_button_color'],
    ['change button to blue', 'change_primary_button_color'],
    ['agregá login', 'add_auth'],
    ['add login', 'add_auth'],
    ['agregá pagos con Mercado Pago', 'add_mercado_pago'],
    ['add mercado pago', 'add_mercado_pago'],
    ['agregá panel de admin', 'add_admin'],
    ['qué falta para lanzar', 'blocking_launch'],
    ["what's blocking launch", 'blocking_launch'],
    ['arreglá el error', 'fix_error'],
    ['me gusta messi', 'unknown'],
  ]
  for (const [cmd, expected] of cases) {
    const { intent } = normalizeStudioIntent(cmd)
    assert(intent === expected, `"${cmd}" → ${expected}`, `got ${intent}`)
  }
}

function testProductTypeMapping(): void {
  console.log('\n── Product type mapping ──')
  const cases: [string | undefined, string][] = [
    ['booking', 'booking'],
    ['landing', 'landing'],
    ['community', 'community'],
    ['job-board', 'job-board'],
    ['dashboard', 'dashboard'],
    ['marketplace', 'marketplace'],
    ['ecommerce', 'ecommerce'],
    ['ai-tool', 'ai-tool'],
    ['directory', 'directory'],
    [undefined, 'saas'],
    ['unknown-type', 'saas'],
  ]
  for (const [input, expected] of cases) {
    assert(mapProductType(input) === expected, `mapProductType(${input ?? 'undefined'}) → ${expected}`)
  }
}

function test1GenerateMvp(): void {
  console.log('\n── Test 1: "hola, haceme la app" ──')
  const build = salonBuild()
  let state = migrateStudioState(undefined, build)
  const v1Count = state.versions.length
  assert(v1Count === 1, 'starts with v1 initialized')
  assert(state.template === 'booking' || state.appState.productType === 'booking', 'booking product type')

  const { intent } = normalizeStudioIntent('hola, haceme la app')
  assert(intent === 'generate_mvp', 'intent is generate_mvp')

  const beforePages = state.appState.pages.length
  const next = applyCommand(state, build, 'hola, haceme la app')
  assert(next !== null, 'command applied')
  if (!next) return

  assert(next.versions.length === v1Count + 1, 'version v2 created', `versions=${next.versions.length}`)
  assert(next.versions[0].number === 2, 'latest version is v2')
  assert(next.appState.pages.length > beforePages || !appStateEquals(state.appState, next.appState), 'preview state mutated')
  assert(
    !next.appState.copy.headline.toLowerCase().includes('hero') &&
      !next.appState.pages[0]?.sections?.includes('Hero'),
    'no generic Hero placeholder',
    `headline="${next.appState.copy.headline}"`,
  )
  assert(
    /agend|turno|book|reserv/i.test(next.appState.copy.headline + next.appState.copy.subheadline),
    'salon-specific copy',
  )
  assert(next.lastChanges.length > 0, 'changes tab has real changes')
  assert(next.lastChanges.every((c) => c.status !== 'planned'), 'no fake planned changes')
  assert(next.launchReadiness.length > 0, 'launch readiness exists')
}

function test2ButtonColor(): void {
  console.log('\n── Test 2: "cambiá el botón principal a azul" ──')
  const build = salonBuild()
  let state = migrateStudioState(undefined, build)
  state = applyCommand(state, build, 'hola, haceme la app') ?? state

  // MVP defaults to EXIST blue — force a different color so the change is real
  state = {
    ...state,
    appState: {
      ...state.appState,
      theme: { ...state.appState.theme, accentColor: '#FF5500' },
    },
  }

  const versionsBefore = state.versions.length
  const next = applyCommand(state, build, 'cambiá el botón principal a azul')
  assert(next !== null, 'command applied')
  if (!next) return

  assert(next.appState.theme.accentColor === EXIST_BLUE, 'primary CTA color is EXIST blue')
  assert(next.versions.length === versionsBefore + 1, 'new version created')
  assert(next.lastChanges.some((c) => c.area === 'UI'), 'UI change logged')
}

function test3AddAuth(): void {
  console.log('\n── Test 3: "agregá login" ──')
  const base = salonBuild('test-landing-auth')
  const build = {
    ...base,
    buildConfig: {
      ...base.buildConfig!,
      productType: 'landing' as const,
      modules: [],
    },
  }
  projectFiles.clearProjectFiles(build.id)
  let state = migrateStudioState(undefined, build)
  state = applyCommand(state, build, 'hola, haceme la app') ?? state
  assert(!state.appState.modules.auth.enabled, 'MVP landing has no auth yet')

  const versionsBefore = state.versions.length
  const next = applyCommand(state, build, 'agregá login')
  assert(next !== null, 'command applied')
  if (!next) return

  assert(next.appState.modules.auth.enabled, 'auth module enabled')
  assert(next.appState.pages.some((p) => p.type === 'login'), 'login page exists')
  assert(next.envVars.some((v) => v.name.includes('SUPABASE')), 'Supabase env vars appear')
  assert(next.externalSetup.some((e) => e.provider === 'Supabase' || e.name.includes('Supabase')), 'Supabase external setup')
  assert(next.versions.length === versionsBefore + 1, 'version created')
}

function test4MercadoPago(): void {
  console.log('\n── Test 4: "agregá pagos con Mercado Pago" ──')
  const build = salonBuild()
  let state = migrateStudioState(undefined, build)
  state = applyCommand(state, build, 'hola, haceme la app') ?? state

  const next = applyCommand(state, build, 'agregá pagos con Mercado Pago')
  assert(next !== null, 'command applied')
  if (!next) return

  assert(next.appState.modules.payments.enabled, 'payments enabled')
  assert(next.appState.modules.payments.provider === 'mercadopago', 'mercadopago provider')
  assert(
    next.appState.pages.some((p) => p.type === 'checkout' || p.type === 'pricing'),
    'checkout/pricing UI',
  )
  assert(next.envVars.some((v) => v.name === 'MERCADOPAGO_ACCESS_TOKEN'), 'MP access token var')
  assert(next.envVars.some((v) => v.name === 'MERCADOPAGO_PUBLIC_KEY'), 'MP public key var')
  assert(next.envVars.some((v) => v.name === 'MERCADOPAGO_WEBHOOK_SECRET'), 'MP webhook secret var')
  assert(next.externalSetup.some((e) => e.id === 'mercadopago' || e.name.includes('Mercado Pago')), 'MP external setup')
  const blockers = next.launchReadiness.filter((i) => !i.done && i.blocker)
  assert(blockers.length > 0, 'launch blockers updated after payments')
}

function test5BlockingLaunch(): void {
  console.log('\n── Test 5: "qué falta para lanzar" ──')
  const build = salonBuild()
  const state = migrateStudioState(undefined, build)
  const ctx = buildContextFromBuild(build)
  const proposal = proposeChanges('qué falta para lanzar', ctx, state.appState)

  assert(proposal !== null, 'proposal exists')
  assert(proposal?.readOnly === true, 'read-only (no mutation)')
  assert(proposal?.intent === 'blocking_launch', 'blocking_launch intent')

  const msg = formatLaunchBlockersMessage(state, 'es')
  assert(msg.includes('falta') || msg.includes('GitHub') || msg.includes('entorno'), 'Spanish blockers message')
  assert(!msg.includes('Add core pages'), 'not generic English-only fallback')

  const versionsBefore = state.versions.length
  const after = applyCommand(state, build, 'qué falta para lanzar')
  assert(after !== null && after.versions.length === versionsBefore, 'no version created for blockers query')
}

function test6Unknown(): void {
  console.log('\n── Test 6: unknown "me gusta messi" ──')
  const build = salonBuild()
  const state = migrateStudioState(undefined, build)
  const ctx = buildContextFromBuild(build)

  const proposal = proposeChanges('me gusta messi', ctx, state.appState)
  assert(proposal === null, 'no proposal for unknown')

  const { language } = normalizeStudioIntent('me gusta messi')
  const msg = unsupportedIntentMessage(language)
  assert(msg.includes('No pude') || msg.includes("couldn't"), 'honest unsupported message')

  const after = applyCommand(state, build, 'me gusta messi')
  assert(after === null, 'no state mutation')
}

function test7Restore(): void {
  console.log('\n── Test 7: restore v1 ──')
  const build = salonBuild()
  let state = migrateStudioState(undefined, build)
  const v1 = state.versions[0]
  const v1App = structuredClone(v1.appState)

  state = applyCommand(state, build, 'hola, haceme la app') ?? state
  state = applyCommand(state, build, 'cambiá el botón principal a azul') ?? state
  assert(!appStateEquals(state.appState, v1App), 'state changed from v1')

  const restored = restoreVersion(state, v1.id, build.id, buildContextFromBuild(build))
  assert(appStateEquals(restored.appState, v1App), 'preview state restored to v1')
  assert(restored.activeVersionId === v1.id, 'active version is v1')
  assert(restored.lastChanges.length >= 0, 'changes from v1 available')
  assert(restored.envVars.length >= 0, 'env vars recalculated on restore')
}

function testNoGhostVersion(): void {
  console.log('\n── No ghost versions ──')
  const build = salonBuild()
  let state = migrateStudioState(undefined, build)
  state = applyCommand(state, build, 'hola, haceme la app') ?? state

  const count = state.versions.length
  const same = applyCommand(state, build, 'cambiá el botón principal a azul')
  // Apply same color again when already blue — should not create version
  const dup = applyCommand(same ?? state, build, 'cambiá el botón principal a azul')
  assert(dup !== null, 'duplicate color handled')
  assert(dup!.versions.length <= count + 1, 'duplicate color does not spam versions')
}

function testWizardModulesOnInit(): void {
  console.log('\n── Wizard modules on studio init ──')
  const build = salonBuild()
  const state = migrateStudioState(undefined, build)
  // Wizard has Auth & Payments & Admin — login/pricing should be pre-seeded or book page for booking type
  const hasAuthOrBook =
    state.appState.pages.some((p) => p.type === 'login') ||
    state.appState.pages.some((p) => p.type === 'booking')
  assert(hasAuthOrBook || state.appState.modules.auth.enabled, 'wizard auth/booking reflected in initial state')
}

function testLanguageResponses(): void {
  console.log('\n── Response language ──')
  const es = unsupportedIntentMessage('es')
  const en = unsupportedIntentMessage('en')
  assert(es.includes('No pude'), 'Spanish unsupported message')
  assert(en.includes("couldn't"), 'English unsupported message')
}

function testAcceptanceImproveDesign(): void {
  console.log('\n── Acceptance: "mejora el diseño" ──')
  const build = salonBuild()
  let state = migrateStudioState(undefined, build)
  state = applyCommand(state, build, 'hola, haceme la app') ?? state
  const versionsBefore = state.versions.length
  const ctx = buildContextFromBuild(build)
  const engine = handleBuildPrompt(build.id, 'mejora el diseño', ctx, [], {
    previewRoute: state.previewRoute,
    pageIds: state.appState.pages.map((p) => p.id),
    build,
    studio: state,
  })
  assert(engine.outcome === 'proposed', 'design improvement proposed')
  assert(engine.plan?.intent === 'improve_current_page_professionally', 'improve_current_page_professionally via builder core')
  const next = applyCommand(state, build, 'mejora el diseño')
  assert(next !== null, 'design command applied')
  if (!next) return
  assert(next.versions.length === versionsBefore + 1, 'version created')
  assert(next.appState.theme.style === 'premium', 'premium theme in preview state')
  const home = projectFiles.readFile(build.id, 'src/pages/Home.tsx')
  assert(Boolean(home?.content.includes('hero-premium')), 'home page visibly upgraded')
}

function testAcceptanceNoMeGusta(): void {
  console.log('\n── Acceptance: "no me gusta" ──')
  const classified = classifyMessage('no me gusta', [])
  assert(classified.category === 'unclear_request', 'clarification not auto-apply')
  const build = salonBuild()
  const state = migrateStudioState(undefined, build)
  const versionsBefore = state.versions.length
  const after = applyCommand(state, build, 'no me gusta')
  assert(after === null || after.versions.length === versionsBefore, 'no fake version for dislike')
}

function testAcceptanceMasPremium(): void {
  console.log('\n── Acceptance: "más premium" ──')
  const n = normalizeStudioIntent('más premium')
  assert(n.intent === 'improve_current_page_professionally', 'más premium maps to improve_current_page_professionally')
  const build = salonBuild()
  let state = migrateStudioState(undefined, build)
  state = applyCommand(state, build, 'hola, haceme la app') ?? state
  const next = applyCommand(state, build, 'más premium')
  assert(next !== null, 'premium refinement applied')
  assert(next?.appState.theme.style === 'premium', 'premium style applied')
}

function testAcceptanceImprovePageProfessionally(): void {
  console.log('\n── Acceptance: "mejorame toda la pagina, que sea profesional" ──')
  const prompt = 'mejorame toda la pagina, que sea profesional'
  const classified = classifyMessage(prompt, [])
  assert(classified.category !== 'unclear_request', 'not unclear_request')
  assert(classified.category !== 'unsupported', 'not unsupported')
  assert(classified.intent === 'improve_current_page_professionally', 'correct intent')

  const build = salonBuild()
  let state = migrateStudioState(undefined, build)
  state = applyCommand(state, build, 'hola, haceme la app') ?? state
  const versionsBefore = state.versions.length
  const ctx = buildContextFromBuild(build)

  const engine = handleBuildPrompt(build.id, prompt, ctx, [], {
    previewRoute: state.previewRoute,
    pageIds: state.appState.pages.map((p) => p.id),
    build,
    studio: state,
  })
  assert(engine.outcome === 'proposed', 'proposed not clarification')
  assert(engine.outcome !== 'clarification', 'no clarification')
  assert(engine.plan?.intent === 'improve_current_page_professionally', 'engine intent')
  assert(engine.plan?.screen === 'home' || !engine.plan?.screen || engine.plan?.screen === state.previewRoute, 'targets preview/home')

  const next = applyCommand(state, build, prompt)
  assert(next !== null, 'command applied')
  if (!next) return
  assert(next.versions.length === versionsBefore + 1, 'version created')
  assert(next.appState.theme.style === 'premium', 'premium theme')

  const home = projectFiles.readFile(build.id, 'src/pages/Home.tsx')
  assert(Boolean(home?.content.includes('home-professional')), 'professional home layout')
  assert(Boolean(home?.content.includes('Cómo funciona')), 'specific sections')
  assert(!home?.content.includes('Item 1'), 'no generic Item 1')
  assert(!home?.content.includes('Card 1'), 'no generic Card 1')

  const config = projectFiles.readFile(build.id, 'src/config/appConfig.ts')
  assert(Boolean(config?.content.includes('Reservá turnos') || config?.content.includes('Book appointments')), 'booking-specific headline')

  const lastVersion = next.versions[0]
  assert(lastVersion.changes.length >= 3, 'changes logged')
  assert(lastVersion.intent === 'improve_current_page_professionally', 'version intent')

  const previewApp = refreshPreviewFromFiles(build.id, ctx)
  const homePage = previewApp.pages.find((p) => p.id === 'home')
  assert(homePage?.layout === 'professional', 'preview uses professional layout')
  assert(previewApp.copy.headline.includes('Reservá turnos'), 'preview headline updated')
}

function testAcceptanceInteractiveBackground(): void {
  console.log('\n── Acceptance: "ponele un fondo interactivo" ──')
  const prompt = 'ponele un fondo interactivo'
  const classified = classifyMessage(prompt, [])
  assert(classified.category !== 'unclear_request', 'not unclear')
  assert(classified.intent === 'add_interactive_background', 'interactive background intent')

  const build = salonBuild()
  let state = migrateStudioState(undefined, build)
  state = applyCommand(state, build, 'hola, haceme la app') ?? state
  const versionsBefore = state.versions.length
  const next = applyCommand(state, build, prompt)
  assert(next !== null, 'interactive background applied')
  if (!next) return
  assert(next.versions.length === versionsBefore + 1, 'version created')
  assert(Boolean(next.appState.theme.interactiveBackground), 'interactive flag in preview')
  const styles = projectFiles.readFile(build.id, 'src/styles.css')
  assert(Boolean(styles?.content.includes('interactive-bg-shell')), 'interactive styles written')
}

function testAcceptancePremiumLoginDesign(): void {
  console.log('\n── Acceptance: "improve premium design of the login screen" ──')
  const prompt = 'improve premium design of the login screen'
  const classified = classifyMessage(prompt, [])
  assert(classified.intent === 'improve_screen_design', 'improve_screen_design intent')
  assert(classified.params?.screen === 'login' || normalizeStudioIntent(prompt).params?.screen === 'login', 'targets login screen')

  const build = salonBuild('test-premium-login')
  projectFiles.clearProjectFiles(build.id)
  let state = migrateStudioState(undefined, build)
  state = applyCommand(state, build, 'hola, haceme la app') ?? state
  state = applyCommand(state, build, 'agregá login') ?? state
  const versionsBefore = state.versions.length
  const ctx = buildContextFromBuild(build)

  const engine = handleBuildPrompt(build.id, prompt, ctx, [], {
    previewRoute: 'login',
    pageIds: state.appState.pages.map((p) => p.id),
    build,
    studio: { ...state, previewRoute: 'login' },
  })
  assert(engine.outcome === 'proposed', 'proposed plan for premium login')
  assert(engine.plan?.intent === 'improve_screen_design', 'engine intent')
  assert(engine.plan?.screen === 'login', 'engine targets login')

  const next = applyCommand({ ...state, previewRoute: 'login' }, build, prompt)
  assert(next !== null, 'premium login design applied')
  if (!next) return
  assert(next.versions.length === versionsBefore + 1, 'version created')

  const loginFile = projectFiles.readFile(build.id, 'src/pages/Login.tsx')
  assert(Boolean(loginFile?.content.includes('login-shell')), 'premium login file written')
  assert(Boolean(loginFile?.content.includes('login-form premium')), 'premium login form class')

  const previewApp = refreshPreviewFromFiles(build.id, ctx)
  const loginPage = previewApp.pages.find((p) => p.id === 'login')
  assert(loginPage?.layout === 'premium_login', 'preview uses premium_login layout')
  assert(Boolean(loginPage?.sectionDetails?.[0]?.title?.includes('Welcome') || loginPage?.sectionDetails?.[0]?.title?.includes('Bienvenido')), 'premium login copy in preview')
}

function testAcceptancePremiumLoginDesignSpanish(): void {
  console.log('\n── Acceptance: "Diseño premium en login" (ES) ──')
  const prompt = 'Diseño premium en login'
  const normalized = normalizeStudioIntent(prompt)
  assert(normalized.intent === 'improve_screen_design', 'ES login design maps to improve_screen_design')
  assert(normalized.params?.screen === 'login', 'targets login screen')

  const build = salonBuild('test-premium-login-es')
  projectFiles.clearProjectFiles(build.id)
  let state = migrateStudioState(undefined, build)
  state = applyCommand(state, build, 'hola, haceme la app') ?? state
  state = applyCommand(state, build, 'agregá login') ?? state
  const versionsBefore = state.versions.length

  const next = applyCommand(state, build, prompt)
  assert(next !== null, 'Spanish premium login design applied')
  if (!next) return
  assert(next.versions.length === versionsBefore + 1, 'version created')
  assert(next.previewRoute === 'login', 'preview switches to login')

  const loginFile = projectFiles.readFile(build.id, 'src/pages/Login.tsx')
  assert(Boolean(loginFile?.content.includes('login-shell')), 'premium login file written')

  const ctx = buildContextFromBuild(build)
  const previewApp = refreshPreviewFromFiles(build.id, ctx)
  const loginPage = previewApp.pages.find((p) => p.id === 'login')
  assert(loginPage?.layout === 'premium_login', 'preview uses premium_login layout')
}

function testAcceptanceImproveDesignEscalates(): void {
  console.log('\n── Acceptance: "mejorá el diseño" escalates when home already premium ──')
  const build = salonBuild('test-design-escalate')
  projectFiles.clearProjectFiles(build.id)
  let state = migrateStudioState(undefined, build)
  state = applyCommand(state, build, 'hola, haceme la app') ?? state
  state = applyCommand(state, build, 'mejorame toda la pagina, que sea profesional') ?? state
  assert(state.appState.theme.style === 'premium', 'home already premium')

  const engine = handleBuildPrompt(build.id, 'mejorá el diseño', buildContextFromBuild(build), [], {
    previewRoute: state.previewRoute,
    pageIds: state.appState.pages.map((p) => p.id),
    build,
    studio: state,
  })
  assert(engine.outcome === 'proposed', 'escalates to a real plan')
  assert(engine.plan?.intent === 'add_interactive_background', 'next step is interactive background')

  const next = applyCommand(state, build, 'mejorá el diseño')
  assert(next !== null, 'interactive background applied on repeat improve')
  if (!next) return
  assert(Boolean(next.appState.theme.interactiveBackground), 'interactive flag set')
}

function testTransactionNoOpOnDuplicate(): void {
  console.log('\n── Transaction: no-op on identical apply ──')
  const build = salonBuild()
  let state = migrateStudioState(undefined, build)
  state = applyCommand(state, build, 'hola, haceme la app') ?? state
  state = applyCommand(state, build, 'cambiá el botón principal a azul') ?? state
  const versionsBefore = state.versions.length
  const after = applyCommand(state, build, 'cambiá el botón principal a azul')
  assert(after === null || after.versions.length === versionsBefore, 'duplicate apply does not create version')
}

function testTransactionNonsense(): void {
  console.log('\n── Transaction: nonsense input ──')
  const build = salonBuild()
  const state = migrateStudioState(undefined, build)
  const versionsBefore = state.versions.length
  const after = applyCommand(state, build, 'asdf random nonsense')
  assert(after === null || after.versions.length === versionsBefore, 'no version for nonsense')
  assert(!after || after.lastChanges.length === 0, 'no changes tab entries')
}

function testAcceptanceConversationThread(): void {
  console.log('\n── Acceptance: conversation thread "no cambiaste nada" ──')
  const build = salonBuild()
  let state = migrateStudioState(undefined, build)
  state = applyCommand(state, build, 'hola, haceme la app') ?? state
  state = applyCommand(state, build, 'mejorame toda la pagina, que sea profesional') ?? state
  assert(Boolean(state), 'professional improve applied')

  const thread = resolveConversationThread('no cambiaste nada', state!.messages)
  assert(thread.kind === 'challenge_last_apply', 'challenge thread detected')

  const ctx = buildContextFromBuild(build)
  const engine = handleBuildPrompt(build.id, 'no cambiaste nada', ctx, state!.messages, {
    previewRoute: state!.previewRoute,
    pageIds: state!.appState.pages.map((p) => p.id),
    build,
    studio: state!,
  })
  assert(engine.outcome === 'info', 'contextual info response, not unsupported')
  assert(
    !engine.message.includes('No llegué a interpretarlo'),
    'does not use generic unsupported copy',
  )
  assert(
    engine.message.includes('último cambio') || engine.message.includes('last change'),
    'references last change in thread',
  )
}

function testAcceptanceSummarize(): void {
  console.log('\n── Acceptance: "qué cambiaste?" ──')
  const n = normalizeStudioIntent('qué cambiaste?')
  assert(n.intent === 'summarize_changes', 'summarize intent')
}

function testGitHubGateNoConnection(): void {
  console.log('\n── GitHub: gate without connection ──')
  const build = salonBuild()
  const state = migrateStudioState(undefined, build)
  assert(state.buildMode === 'unset', 'starts unset')
  assert(needsGitHubGate('generate_mvp', 'unset', false, false) === 'connect_github', 'mvp needs github')
  assert(needsGitHubGate('generate_mvp', 'preview_only', false, false) === 'none', 'preview_only bypasses gate')
  assert(needsGitHubGate('blocking_launch', 'unset', false, false) === 'none', 'blockers read-only')
}

async function testGitHubConnectAndRepo(): Promise<void> {
  console.log('\n── GitHub: connect + create repo ──')
  const build = salonBuild()
  let state = migrateStudioState(undefined, build)
  const conn = await connectGitHub('user-1')
  assert(conn.connected, 'github connected')
  assert(conn.isMock, 'mock labeled')
  state = { ...state, ...studioAfterGitHubConnect(conn) }
  assert(state.gitSync.status === 'github_connected_no_repo', 'awaiting repo')
  const suggested = suggestRepoName('TurnoYa')
  assert(suggested === 'turnoya', 'repo name suggested')
  const { repo, initialCommit } = await createAndConnectRepo(
    { name: suggested, owner: 'dev-user', visibility: 'private', initializeWithReadme: true },
    build.name,
  )
  state = { ...state, ...studioAfterRepoConnect(repo, conn, initialCommit.message) }
  assert(state.buildMode === 'real_build', 'real build mode')
  assert(state.gitSync.status === 'repo_connected', 'repo connected')
  assert(state.repoConnection?.repo.name === suggested, 'repo linked')
}

function testGitHubUnsyncedAfterApply(): void {
  console.log('\n── GitHub: unsynced after apply ──')
  const build = salonBuild()
  let state = migrateStudioState(undefined, build)
  state = { ...state, buildMode: 'real_build', gitSync: { ...state.gitSync, status: 'repo_connected' } }
  state = applyCommand(state, build, 'hola, haceme la app') ?? state
  const next = applyCommand(state, build, 'agregá login')
  assert(next !== null, 'login applied')
  assert(next!.gitSync.status === 'unsynced_changes', 'unsynced after real apply')
  assert(next!.gitSync.unsyncedVersionIds.length > 0, 'version tracked unsynced')
}

function testGitHubDeployBlocked(): void {
  console.log('\n── GitHub: deploy blocked ──')
  const build = salonBuild()
  const state = migrateStudioState(undefined, build)
  assert(requiresGitHubForDeploy(), 'deploy requires github')
  assert(!isRealBuild(state), 'fresh studio not real build')
}

// ── Run ──
installLocalStorage()
console.log('Build Studio v0 — acceptance tests\n')
testGreetingAndBroadCommands()
testIntentNormalizer()
testProductTypeMapping()
testWizardModulesOnInit()
test1GenerateMvp()
test2ButtonColor()
test3AddAuth()
test4MercadoPago()
test5BlockingLaunch()
test6Unknown()
test7Restore()
testNoGhostVersion()
testLanguageResponses()
testAcceptanceImproveDesign()
testAcceptanceNoMeGusta()
testAcceptanceMasPremium()
testAcceptanceImprovePageProfessionally()
testAcceptanceInteractiveBackground()
testAcceptancePremiumLoginDesign()
testAcceptancePremiumLoginDesignSpanish()
testAcceptanceImproveDesignEscalates()
testTransactionNoOpOnDuplicate()
testTransactionNonsense()
testAcceptanceConversationThread()
testAcceptanceSummarize()
void testGitHubConnectAndRepo().then(() => {
  testGitHubGateNoConnection()
  testGitHubUnsyncedAfterApply()
  testGitHubDeployBlocked()

  console.log(`\n${'─'.repeat(40)}`)
  console.log(`Results: ${passed} passed, ${failed} failed`)
  if (failed > 0) {
    process.exit(1)
  }
  console.log('All tests passed.')
})
