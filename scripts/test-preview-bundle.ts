/**
 * Preview bundle acceptance test — run: npm run test:preview
 */
import type { Build } from '../src/types/build'
import { buildContextFromBuild } from '../src/services/buildStudio/types'
import { applyBuildPlan, handleBuildPrompt } from '../src/services/buildEngine/buildEngine'
import * as projectFiles from '../src/services/projectFiles/projectFileService'
import { buildPreviewBundle, previewFilesToRecord } from '../src/services/preview/previewBundle'
import { bundlePreviewProject, buildPreviewHtml } from '../server/preview/bundleProject'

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

function salonBuild(id: string): Build {
  return {
    id,
    userId: 'user-1',
    name: 'TurnoYa',
    originalIdea: 'Agendar turnos online',
    buildConfig: {
      productType: 'booking',
      modules: ['Auth & accounts'],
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
    },
    studio: { messages: [], versions: [], pendingPlan: null },
  }
}

console.log('\n=== Preview Bundle Tests ===\n')

installLocalStorage()

{
  const build = salonBuild('preview-t1')
  projectFiles.clearProjectFiles(build.id)
  const ctx = buildContextFromBuild(build)

  const promptResult = handleBuildPrompt(build.id, 'haceme la app', ctx)
  assert(promptResult.outcome === 'proposed' && Boolean(promptResult.plan), 'T1 plan proposed')

  const applied = applyBuildPlan(build.id, promptResult.plan!, ctx, crypto.randomUUID())
  assert(applied.applied, 'T1 MVP applied')

  const bundle = buildPreviewBundle(build.id, ctx, 'home')
  assert(bundle !== null, 'T1 preview bundle built')
  assert(Boolean(bundle?.['/App.tsx']), 'T1 has App.tsx')
  assert(Boolean(bundle?.['/index.tsx']), 'T1 has index.tsx')
  assert(Boolean(bundle?.['/styles.css']), 'T1 has styles.css')

  const files = previewFilesToRecord(bundle!)
  const { js, css } = await bundlePreviewProject({ files })
  assert(js.length > 500, 'T1 JS bundle non-trivial', `len=${js.length}`)
  assert(js.includes('createRoot'), 'T1 bundle includes React mount')
  assert(!js.includes('esm.sh'), 'T1 bundle does not depend on esm.sh')

  const html = buildPreviewHtml(js, css, 'TurnoYa')
  assert(html.includes('<div id="root">'), 'T1 HTML has root mount')
  assert(html.includes('exist-preview-error'), 'T1 HTML has error overlay')
}

// T2: Vercel-style fallback — no node_modules, pre-built vendor alias
{
  process.env.EXIST_PREVIEW_FORCE_VENDOR = '1'
  const build = salonBuild('preview-t2')
  projectFiles.clearProjectFiles(build.id)
  const ctx = buildContextFromBuild(build)
  const promptResult = handleBuildPrompt(build.id, 'haceme la app', ctx)
  applyBuildPlan(build.id, promptResult.plan!, ctx, crypto.randomUUID())

  const bundle = buildPreviewBundle(build.id, ctx, 'home')
  assert(bundle !== null, 'T2 preview bundle built')

  const files = previewFilesToRecord(bundle!)
  const { js } = await bundlePreviewProject({ files })
  assert(js.length > 500, 'T2 vendor-alias bundle non-trivial', `len=${js.length}`)
  assert(js.includes('createRoot'), 'T2 vendor-alias bundle mounts React')
  delete process.env.EXIST_PREVIEW_FORCE_VENDOR
}

console.log(`\n${passed} passed, ${failed} failed\n`)
process.exit(failed > 0 ? 1 : 0)
