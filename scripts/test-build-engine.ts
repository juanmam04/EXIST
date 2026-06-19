/**
 * Construction engine acceptance tests — run: npm run test:engine
 */
import type { Build } from '../src/types/build'
import type { StudioChange } from '../src/types/studio'
import { buildContextFromBuild } from '../src/services/buildStudio/types'
import { normalizeStudioIntent } from '../src/services/buildStudio/intentNormalizer'
import { migrateStudioState } from '../src/services/buildStudioService'
import {
  applyBuildPlan,
  createEngineVersionMeta,
  ensureProjectFiles,
  getEngineLaunchBlockers,
  handleBuildPrompt,
  prepareGitChangeSet,
} from '../src/services/buildEngine/buildEngine'
import { createBuildPlan } from '../src/services/buildEngine/buildPlans'
import type { StudioIntent } from '../src/types/studio'
import * as projectFiles from '../src/services/projectFiles/projectFileService'
import { inspectAppConfig, refreshPreviewFromFiles } from '../src/services/preview/previewRuntime'

let passed = 0
let failed = 0

function assert(condition: boolean, name: string, detail?: string): void {
  if (condition) {
    passed++
    console.log(`  ✓ ${name}`)
  } else {
    failed++
    console.error(`  ✗ ${name}${detail ? ` — ${detail}` : ''}`)
  }
}

function installLocalStorage(): void {
  const data = new Map<string, string>()
  const storage = {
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
  }
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true })
}

function salonBuild(id = 'test-engine-salon'): Build {
  return {
    id,
    userId: 'user-1',
    name: 'TurnoYa',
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
        slug: 'turnoya',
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
    },
  }
}

const TEST_PROMPT_INTENTS: Record<string, StudioIntent> = {
  'haceme la app': 'generate_mvp',
  'cambiá el botón a azul': 'change_primary_button_color',
  'cambiá el botón a rojo': 'change_accent_color',
  'agregá login': 'add_auth',
  'agregá mercado pago': 'add_mercado_pago',
  'generá la fase 2': 'generate_phase_two',
  'generar mvp': 'generate_mvp',
}

function applyPrompt(build: Build, prompt: string, versionNumber = 1): {
  versionId: string
  changedFiles: string[]
  changes: StudioChange[]
  intent: string
} | null {
  const ctx = buildContextFromBuild(build)
  ensureProjectFiles(build.id, ctx)
  const key = prompt.trim().toLowerCase()
  const intent = TEST_PROMPT_INTENTS[key]
  const result = intent
    ? (() => {
        const plan = createBuildPlan(build.id, intent, prompt, ctx, 'es', {
          previewRoute: 'home',
          pageIds: [],
          accentColor: intent === 'change_accent_color' ? '#FF3B30' : undefined,
        })
        return plan ? { outcome: 'proposed' as const, plan } : null
      })()
    : handleBuildPrompt(build.id, prompt, ctx)
  if (!result || result.outcome !== 'proposed' || !result.plan) return null
  const versionId = crypto.randomUUID()
  const applied = applyBuildPlan(build.id, result.plan, ctx, versionId)
  if (!applied.applied || applied.changedFiles.length === 0) return null
  const meta = createEngineVersionMeta(result.plan, applied, versionNumber)
  return {
    versionId,
    changedFiles: meta.changedFiles,
    changes: meta.changes,
    intent: result.plan.intent,
  }
}

function snapshotCount(buildId: string): number {
  const store = projectFiles._loadStoreForTests(buildId)
  return store.snapshots.length
}

console.log('\n=== Construction Engine Tests ===\n')

installLocalStorage()

// Test 1: generate MVP
{
  const build = salonBuild('engine-t1')
  projectFiles.clearProjectFiles(build.id)
  const ctx = buildContextFromBuild(build)

  const promptResult = (() => {
    const plan = createBuildPlan(build.id, 'generate_mvp', 'haceme la app', ctx, 'es', {
      previewRoute: 'home',
      pageIds: [],
    })
    return plan ? { outcome: 'proposed' as const, plan } : { outcome: 'info' as const }
  })()
  assert(promptResult.outcome === 'proposed', 'T1 intent → proposed plan')
  assert(promptResult.plan?.intent === 'generate_mvp', 'T1 intent is generate_mvp', String(promptResult.plan?.intent))

  const applied = applyPrompt(build, 'haceme la app')
  assert(Boolean(applied), 'T1 plan applied')
  assert(projectFiles.fileExists(build.id, 'src/pages/Home.tsx'), 'T1 Home.tsx exists')
  assert(
    projectFiles.fileExists(build.id, 'src/pages/Booking.tsx') || projectFiles.fileExists(build.id, 'src/pages/Dashboard.tsx'),
    'T1 booking-related page exists',
  )

  const preview = refreshPreviewFromFiles(build.id, ctx)
  assert(preview.pages.length > 0, 'T1 preview has pages')
  assert(preview.copy.headline.length > 0, 'T1 preview headline set')

  assert(snapshotCount(build.id) >= 1, 'T1 file snapshot created')
  assert((applied?.changedFiles.length ?? 0) > 0, 'T1 changed files recorded')
}

// Test 2: button color
{
  const build = salonBuild('engine-t2')
  projectFiles.clearProjectFiles(build.id)
  const ctx = buildContextFromBuild(build)
  applyPrompt(build, 'haceme la app')

  const colorResult = (() => {
    const plan = createBuildPlan(build.id, 'change_primary_button_color', 'cambiá el botón a azul', ctx, 'es')
    return plan ? { plan } : null
  })()
  assert(colorResult?.plan?.intent === 'change_primary_button_color' || colorResult?.plan?.intent === 'change_accent_color', 'T2 color intent', String(colorResult?.plan?.intent))

  const applied = applyPrompt(build, 'cambiá el botón a azul', 2)
  const config = inspectAppConfig(build.id)
  assert(config?.theme.accentColor === '#0A84FF', 'T2 accentColor is EXIST blue', String(config?.theme.accentColor))

  const preview = refreshPreviewFromFiles(build.id, ctx)
  assert(preview.theme.accentColor === '#0A84FF', 'T2 preview accent updated')
  assert((applied?.changedFiles.some((f) => f.includes('appConfig')) ?? false), 'T2 appConfig changed')
  assert(snapshotCount(build.id) >= 2, 'T2 version snapshot')
}

// Test 3: add auth
{
  const build = salonBuild('engine-t3')
  projectFiles.clearProjectFiles(build.id)
  applyPrompt(build, 'haceme la app')

  const promptResult = (() => {
    const plan = createBuildPlan(build.id, 'add_auth', 'agregá login', buildContextFromBuild(build), 'es')
    return plan ? { plan } : null
  })()
  assert(promptResult?.plan?.intent === 'add_auth', 'T3 add_auth intent')

  applyPrompt(build, 'agregá login', 2)
  assert(projectFiles.fileExists(build.id, 'src/pages/Login.tsx'), 'T3 Login.tsx created')

  const config = inspectAppConfig(build.id)
  assert(config?.modules.auth === true, 'T3 auth module enabled')

  const preview = refreshPreviewFromFiles(build.id, buildContextFromBuild(build))
  assert(preview.modules.auth.enabled, 'T3 preview auth enabled')
  assert(preview.pages.some((p) => p.type === 'login'), 'T3 preview has login page')
  assert(snapshotCount(build.id) >= 2, 'T3 version created')
}

// Test 4: Mercado Pago
{
  const build = salonBuild('engine-t4')
  projectFiles.clearProjectFiles(build.id)
  const ctx = buildContextFromBuild(build)
  applyPrompt(build, 'haceme la app')

  const promptResult = (() => {
    const plan = createBuildPlan(build.id, 'add_mercado_pago', 'agregá Mercado Pago', ctx, 'es')
    return plan ? { plan } : null
  })()
  assert(
    promptResult?.plan?.intent === 'add_mercado_pago' || promptResult?.plan?.intent === 'add_payments',
    'T4 payments intent',
    String(promptResult?.plan?.intent),
  )

  applyPrompt(build, 'agregá Mercado Pago', 2)
  assert(projectFiles.fileExists(build.id, 'src/pages/Pricing.tsx'), 'T4 Pricing.tsx')
  assert(projectFiles.fileExists(build.id, 'src/pages/Checkout.tsx'), 'T4 Checkout.tsx')

  const config = inspectAppConfig(build.id)
  assert(config?.modules.payments === true, 'T4 payments module on')

  const studio = migrateStudioState(undefined, build)
  const blockers = getEngineLaunchBlockers(build.id, studio, ctx, 'es')
  assert(blockers.toLowerCase().includes('mercadopago') || blockers.toLowerCase().includes('pago'), 'T4 launch blockers mention payments')
  assert(snapshotCount(build.id) >= 2, 'T4 version created')
}

// Test 5: blocking launch — no version
{
  const build = salonBuild('engine-t5')
  projectFiles.clearProjectFiles(build.id)
  const ctx = buildContextFromBuild(build)
  applyPrompt(build, 'haceme la app')
  const before = snapshotCount(build.id)

  const result = handleBuildPrompt(build.id, 'qué falta para lanzar', ctx)
  assert(result.outcome === 'read_only', 'T5 read_only outcome')
  assert(snapshotCount(build.id) === before, 'T5 no new snapshot')

  const studio = migrateStudioState(undefined, build)
  const msg = getEngineLaunchBlockers(build.id, studio, ctx, 'es')
  assert(msg.length > 20, 'T5 real blockers message')
}

// Test 6: restore version
{
  const build = salonBuild('engine-t6')
  projectFiles.clearProjectFiles(build.id)
  const ctx = buildContextFromBuild(build)
  applyPrompt(build, 'haceme la app')
  const v1Color = inspectAppConfig(build.id)?.theme.accentColor

  applyPrompt(build, 'cambiá el botón a rojo', 2)
  const v2Color = inspectAppConfig(build.id)?.theme.accentColor
  assert(v2Color === '#FF3B30', 'T6 v2 is red', String(v2Color))

  const snapshots = projectFiles._loadStoreForTests(build.id).snapshots
  const v1Snapshot = snapshots.find((s) => s.command === 'haceme la app') ?? snapshots[snapshots.length - 1]
  projectFiles.restoreFileSnapshot(build.id, v1Snapshot)
  const restoredColor = inspectAppConfig(build.id)?.theme.accentColor
  assert(restoredColor === v1Color, 'T6 files restored to v1 accent', String(restoredColor))

  const preview = refreshPreviewFromFiles(build.id, ctx)
  assert(preview.theme.accentColor === v1Color, 'T6 preview restored')
}

// Test 7: PR mock with real files
{
  const build = salonBuild('engine-t7')
  projectFiles.clearProjectFiles(build.id)
  const applied = applyPrompt(build, 'haceme la app')
  assert(Boolean(applied), 'T7 applied MVP')

  const version = {
    id: applied!.versionId,
    command: 'haceme la app',
    number: 1,
    changes: applied!.changes,
  }
  const changeSet = prepareGitChangeSet(build.id, version, applied!.intent, [], [])
  assert(changeSet.changedFiles.length > 0, 'T7 PR has changed files')
  assert(changeSet.prBody.includes('src/'), 'T7 PR body lists file paths')
  assert(changeSet.prBody.includes('mock'), 'T7 PR notes mock sync')
}

// Test 8: phase 2 + chip aliases
{
  const build = salonBuild('engine-t8')
  projectFiles.clearProjectFiles(build.id)
  const ctx = buildContextFromBuild(build)

  assert(normalizeStudioIntent('generá la fase 2').intent === 'unknown', 'T8 phase 2 delegated to AI in production')
  assert(normalizeStudioIntent('Generar MVP').intent === 'unknown', 'T8 Generar MVP delegated to AI in production')

  const phasePlan = createBuildPlan(build.id, 'generate_phase_two', 'generá la fase 2', ctx, 'es', {
    previewRoute: 'home',
    pageIds: [],
  })
  assert(Boolean(phasePlan), 'T8 phase 2 plan can be built explicitly')
  assert((phasePlan?.fileOperations.length ?? 0) > 0, 'T8 phase 2 has file ops')

  const applied = applyPrompt(build, 'haceme la app')
  assert(Boolean(applied), 'T8 mvp first')
  const phaseApplied = applyPrompt(build, 'generá la fase 2', 2)
  assert(Boolean(phaseApplied), 'T8 phase 2 applied')
  assert(projectFiles.fileExists(build.id, 'src/pages/Admin.tsx'), 'T8 admin page')
}

console.log(`\n${passed} passed, ${failed} failed\n`)
if (failed > 0) process.exit(1)
