import type {
  AffectedArea,
  BuildAgentPlan,
  DesignChangePlan,
  ExternalSetupItem,
  FileDiff,
  LaunchBlocker,
  StudioActivityEntry,
  StudioChangeEntry,
  StudioEnvVar,
} from '../../types/buildAgent'
import type { StudioBlock, StudioState, StudioTheme, StudioVersion } from '../../types/studio'
import {
  HOME_PAGE_FILE,
  serializeHome,
  syncPreviewFromFiles,
  THEME_FILE,
} from '../../lib/studioProjectFiles'
import { applyFileEdit, patchJsonFile } from './fileEditor'
import {
  friendlySummaryForModules,
  friendlySummaryForThemeChange,
  friendlySummaryFromChanges,
  nextStepsAfterApply,
  summarizeFileDiffs,
} from './friendlySummary'
import { ensureProjectFiles, findAffectedFiles } from './projectInspector'
import { explainConcept } from './studioExplanations'

function block(
  type: StudioBlock['type'],
  title: string,
  extra?: Partial<StudioBlock>,
): StudioBlock {
  return { id: crypto.randomUUID(), type, title, ...extra }
}

function hasBlock(blocks: StudioBlock[], type: StudioBlock['type']): boolean {
  return blocks.some((b) => b.type === type)
}

function normalizeCmd(cmd: string): string {
  return cmd.trim().toLowerCase()
}

function applyBlockPatches(
  blocks: StudioBlock[],
  patches: DesignChangePlan['blockPatches'],
  buildName: string,
): { blocks: StudioBlock[]; changes: string[] } {
  const changes: string[] = []
  let next = [...blocks]

  for (const patch of patches ?? []) {
    if (patch.action === 'add' && patch.blockType) {
      if (hasBlock(next, patch.blockType)) continue
      switch (patch.blockType) {
        case 'hero':
          next.splice(1, 0, block('hero', buildName, { subtitle: 'Ship faster with EXIST.', cta: 'Get started' }))
          changes.push('Hero agregado')
          break
        case 'features':
          next.splice(2, 0, block('features', 'Why it works', {
            items: ['Fast setup', 'Clear outcomes', 'Built for real users'],
          }))
          changes.push('Feature cards agregadas')
          break
        case 'pricing':
          next.push(block('pricing', 'Pricing', {
            items: ['Free — explore', 'Pro — $12/mo', 'Team — custom'],
            cta: 'Choose plan',
          }))
          changes.push('Sección de pricing agregada')
          break
        case 'auth':
          next.push(block('auth', 'Sign in / Sign up', {
            subtitle: 'Email + password',
            items: ['Create account', 'Secure session', 'Profile'],
          }))
          changes.push('Auth preview agregado')
          break
        case 'admin':
          next.push(block('admin', 'Admin dashboard', {
            items: ['Users overview', 'Activity feed', 'Settings'],
          }))
          changes.push('Admin dashboard agregado')
          break
        case 'dashboard':
          next.push(block('dashboard', 'Dashboard', {
            items: ['Overview', 'Recent activity', 'Quick actions'],
          }))
          changes.push('Dashboard agregado')
          break
        case 'cta':
          next.splice(next.length - 1, 0, block('cta', 'Join now', { cta: 'Get early access' }))
          changes.push('CTA agregado')
          break
        default:
          break
      }
    }
    if (patch.action === 'update' && patch.blockType === 'hero') {
      const idx = next.findIndex((b) => b.type === 'hero')
      if (idx >= 0) {
        next[idx] = {
          ...next[idx],
          subtitle: 'La forma más simple de lanzar tu producto.',
          cta: 'Empezar gratis',
        }
        changes.push('Hero actualizado con CTA premium')
      }
    }
    if (patch.action === 'fix') {
      changes.push('Layout mobile corregido')
    }
  }

  return { blocks: next, changes }
}

function mercadoPagoSetup(): {
  envVars: StudioEnvVar[]
  externalSetup: ExternalSetupItem[]
  blockers: LaunchBlocker[]
  modules: string[]
} {
  return {
    modules: ['payments', 'mercado-pago'],
    envVars: [
      {
        key: 'MERCADO_PAGO_ACCESS_TOKEN',
        description: 'Token de acceso de Mercado Pago',
        simpleExplanation: explainConcept('mercadoPago'),
        required: true,
        configured: false,
        category: 'payments',
      },
      {
        key: 'MERCADO_PAGO_WEBHOOK_SECRET',
        description: 'Secreto para validar webhooks',
        simpleExplanation: explainConcept('webhook'),
        required: true,
        configured: false,
        category: 'payments',
      },
    ],
    externalSetup: [
      {
        id: crypto.randomUUID(),
        title: 'Cuenta Mercado Pago vendedor',
        simpleExplanation: 'Necesitás una cuenta de vendedor en Mercado Pago.',
        whyNeeded: 'Sin cuenta no podés cobrar.',
        canSkip: true,
        canDoLater: true,
        status: 'pending',
        category: 'payments',
      },
      {
        id: crypto.randomUUID(),
        title: 'Configurar webhook de pagos',
        simpleExplanation: explainConcept('webhook'),
        whyNeeded: 'Para confirmar pagos automáticamente.',
        canSkip: false,
        canDoLater: false,
        status: 'pending',
        category: 'payments',
      },
    ],
    blockers: [
      {
        id: crypto.randomUUID(),
        label: 'Mercado Pago no configurado',
        simpleExplanation: 'Faltan claves API y webhook.',
        resolved: false,
        category: 'payments',
      },
    ],
  }
}

function authSetup(): {
  envVars: StudioEnvVar[]
  externalSetup: ExternalSetupItem[]
  modules: string[]
} {
  return {
    modules: ['auth'],
    envVars: [
      {
        key: 'SUPABASE_URL',
        description: 'URL del proyecto Supabase',
        simpleExplanation: explainConcept('database'),
        required: true,
        configured: false,
        category: 'database',
      },
      {
        key: 'SUPABASE_ANON_KEY',
        description: 'Clave pública de Supabase',
        simpleExplanation: 'Permite login seguro desde el frontend.',
        required: true,
        configured: false,
        category: 'auth',
      },
    ],
    externalSetup: [
      {
        id: crypto.randomUUID(),
        title: 'Proyecto Supabase',
        simpleExplanation: explainConcept('database'),
        whyNeeded: 'Para guardar usuarios y sesiones.',
        canSkip: true,
        canDoLater: true,
        status: 'pending',
        category: 'auth',
      },
    ],
  }
}

export interface ApplyPlanResult {
  studio: StudioState
  version: StudioVersion
  changes: string[]
  humanChanges: string[]
  fileDiffs: FileDiff[]
  friendlySummary: string
  changeEntry: StudioChangeEntry
  activityEntry: StudioActivityEntry
}

function nextVersionMeta(studio: StudioState): { versionNumber: number; versionLabel: string } {
  const n = (studio.versionCounter ?? studio.versions.length) + 1
  return { versionNumber: n, versionLabel: `v${n}` }
}

/** Simulate file edits for review (before apply). */
export function computePlanFileDiffs(
  studio: StudioState,
  plan: DesignChangePlan,
  buildName: string,
): FileDiff[] {
  const active = studio.versions.find((v) => v.id === studio.activeVersionId) ?? studio.versions[0]
  let files = ensureProjectFiles(studio, buildName, active?.blocks ?? [])
  const diffs: FileDiff[] = []

  if (plan.themePatch && Object.keys(plan.themePatch).length) {
    const r = patchJsonFile(files, THEME_FILE, plan.themePatch)
    files = r.files
    diffs.push(r.diff)
  }

  let blocks = [...(active?.blocks ?? [])]
  if (plan.blockPatches?.length) {
    const blockResult = applyBlockPatches(blocks, plan.blockPatches, buildName)
    blocks = blockResult.blocks
    const r = applyFileEdit(files, HOME_PAGE_FILE, serializeHome(blocks))
    files = r.files
    diffs.push(r.diff)
  }

  for (const fw of plan.fileWrites ?? []) {
    const r = applyFileEdit(files, fw.path, fw.content)
    diffs.push(r.diff)
  }

  return diffs
}

function buildFriendlySummary(
  plan: DesignChangePlan,
  versionLabel: string,
  gitSynced: boolean,
  humanChanges: string[],
): string {
  if (plan.themePatch?.accentColor) {
    return friendlySummaryForThemeChange(plan.themePatch, versionLabel, gitSynced)
  }
  if (plan.moduleAdds?.length) {
    return friendlySummaryForModules(plan.moduleAdds, versionLabel, gitSynced)
  }
  return friendlySummaryFromChanges(humanChanges, versionLabel, gitSynced, plan.affectedAreas)
}

export function applyDesignPlan(
  studio: StudioState,
  plan: DesignChangePlan,
  command: string,
  buildName: string,
): ApplyPlanResult {
  const active = studio.versions.find((v) => v.id === studio.activeVersionId) ?? studio.versions[0]
  const undoSnapshot = {
    versionId: studio.activeVersionId,
    versionNumber: active?.versionNumber ?? studio.versionCounter,
    files: studio.files.map((f) => ({ ...f })),
    theme: { ...studio.theme },
    blocks: [...(active?.blocks ?? [])],
    modules: [...studio.modules],
  }

  let files = ensureProjectFiles(studio, buildName, active?.blocks ?? [])
  const fileDiffs: FileDiff[] = []
  let blocks = [...(active?.blocks ?? [])]
  const appliedChanges: string[] = [...plan.changes]
  const humanChanges: string[] = [...plan.humanChanges]
  let theme = { ...studio.theme }
  let modules = [...studio.modules]
  let envVars = [...studio.envVars]
  let externalSetup = [...studio.externalSetup]
  let launchBlockers = [...studio.launchBlockers]
  let previewMode = studio.previewMode
  let previewErrors = [...studio.previewErrors]

  if (plan.themePatch && Object.keys(plan.themePatch).length) {
    const r = patchJsonFile(files, THEME_FILE, plan.themePatch)
    files = r.files
    fileDiffs.push(r.diff)
    theme = { ...theme, ...plan.themePatch }
  }

  if (plan.blockPatches?.length) {
    const blockResult = applyBlockPatches(blocks, plan.blockPatches, buildName)
    blocks = blockResult.blocks
    appliedChanges.push(...blockResult.changes)
    const r = applyFileEdit(files, HOME_PAGE_FILE, serializeHome(blocks))
    files = r.files
    fileDiffs.push(r.diff)
  }

  if (plan.mobileFixes?.length) {
    previewMode = 'mobile'
    previewErrors = []
    appliedChanges.push(...plan.mobileFixes)
    humanChanges.push('Arreglé el layout en mobile')
  }

  if (plan.moduleAdds) {
    for (const mod of plan.moduleAdds) {
      if (!modules.includes(mod)) modules.push(mod)
    }
  }

  if (plan.envVarAdds) {
    for (const ev of plan.envVarAdds) {
      if (!envVars.some((e) => e.key === ev.key)) {
        envVars.push({ ...ev, required: true, configured: false })
      }
    }
  }

  if (plan.externalSetupAdds) {
    for (const item of plan.externalSetupAdds) {
      externalSetup.push({
        id: crypto.randomUUID(),
        ...item,
        canSkip: true,
        canDoLater: true,
        status: 'pending',
      })
    }
  }

  if (plan.launchBlockerAdds) {
    for (const label of plan.launchBlockerAdds) {
      launchBlockers.push({
        id: crypto.randomUUID(),
        label,
        simpleExplanation: label,
        resolved: false,
        category: 'other',
      })
    }
  }

  for (const fw of plan.fileWrites ?? []) {
    const r = applyFileEdit(files, fw.path, fw.content)
    files = r.files
    fileDiffs.push(r.diff)
    appliedChanges.push(`Archivo: ${fw.path}`)
  }

  const synced = syncPreviewFromFiles({ ...studio, files }, blocks)
  blocks = synced.blocks
  theme = synced.theme
  files = synced.files

  const { versionNumber, versionLabel } = nextVersionMeta(studio)
  const friendlySummary = buildFriendlySummary(plan, versionLabel, false, humanChanges)
  const fileHuman = summarizeFileDiffs(fileDiffs)
  const allHuman = [...humanChanges, ...fileHuman.filter((f) => !humanChanges.includes(f))]

  const version: StudioVersion = {
    id: crypto.randomUUID(),
    versionNumber,
    versionLabel,
    command,
    summary: appliedChanges.slice(0, 4).join(' · '),
    friendlySummary,
    blocks,
    theme,
    modules,
    fileDiffs,
    createdAt: new Date().toISOString(),
  }

  const changeEntry: StudioChangeEntry = {
    id: crypto.randomUUID(),
    summary: version.summary,
    friendlySummary,
    areas: plan.affectedAreas,
    affectedFiles: plan.affectedFiles,
    fileDiffs,
    createdAt: version.createdAt,
    versionId: version.id,
    versionLabel,
  }

  const activityEntry: StudioActivityEntry = {
    id: crypto.randomUUID(),
    type: 'apply',
    message: friendlySummary,
    createdAt: version.createdAt,
  }

  const nextStudio: StudioState = {
    ...studio,
    theme,
    modules,
    envVars,
    externalSetup,
    launchBlockers,
    previewMode,
    previewErrors,
    files,
    versionCounter: versionNumber,
    undoSnapshot,
    versions: [version, ...studio.versions].slice(0, 30),
    activeVersionId: version.id,
    changes: [changeEntry, ...studio.changes].slice(0, 50),
    activityLog: [activityEntry, ...studio.activityLog].slice(0, 100),
    gitStatus: {
      ...studio.gitStatus,
      synced: false,
      pendingChanges: studio.gitStatus.pendingChanges + 1,
    },
  }

  return {
    studio: nextStudio,
    version,
    changes: appliedChanges,
    humanChanges: allHuman,
    fileDiffs,
    friendlySummary,
    changeEntry,
    activityEntry,
  }
}

export function buildPlanFromPrompt(
  prompt: string,
  buildName: string,
  studio: StudioState,
  imagePlan?: DesignChangePlan,
): DesignChangePlan {
  const cmd = normalizeCmd(prompt)
  const affectedFileMatches = findAffectedFiles(prompt, studio)
  const affectedFiles = affectedFileMatches.map((m) => m.path)

  if (imagePlan) {
    return {
      ...imagePlan,
      humanChanges: imagePlan.humanChanges?.length ? imagePlan.humanChanges : imagePlan.changes,
      affectedFiles: [...new Set([...affectedFiles, ...imagePlan.affectedFiles])],
    }
  }

  const affectedAreas: AffectedArea[] = ['UI']
  const changes: string[] = []
  const humanChanges: string[] = []
  const blockPatches: DesignChangePlan['blockPatches'] = []
  let themePatch: Partial<StudioTheme> | undefined
  let moduleAdds: string[] | undefined
  let envVarAdds: DesignChangePlan['envVarAdds']
  let externalSetupAdds: DesignChangePlan['externalSetupAdds']
  let launchBlockerAdds: string[] | undefined
  let fileWrites: DesignChangePlan['fileWrites']

  if (/\b(mercado\s*pago|mercadopago)\b/.test(cmd)) {
    const mp = mercadoPagoSetup()
    moduleAdds = mp.modules
    envVarAdds = mp.envVars.map((e) => ({
      key: e.key,
      description: e.description,
      simpleExplanation: e.simpleExplanation,
      category: e.category,
    }))
    externalSetupAdds = mp.externalSetup.map((e) => ({
      title: e.title,
      simpleExplanation: e.simpleExplanation,
      whyNeeded: e.whyNeeded,
      category: e.category,
    }))
    launchBlockerAdds = mp.blockers.map((b) => b.label)
    blockPatches.push({ action: 'add', blockType: 'pricing', details: 'checkout Mercado Pago' })
    humanChanges.push('Agregué pagos con Mercado Pago al preview')
    changes.push('Mercado Pago module', 'checkout preview', 'env vars', 'external setup')
    affectedAreas.push('Payments', 'Modules', 'Env', 'Components')
    fileWrites = [
      {
        path: 'src/lib/payments/mercadoPago.ts',
        content: `// Mercado Pago integration stub\nexport async function createPreference(amount: number) {\n  // TODO: wire MERCADO_PAGO_ACCESS_TOKEN\n  return { id: 'pref_mock' }\n}\n`,
      },
    ]
  } else if (/\b(payment|pago|pagos|billing|checkout)\b/.test(cmd)) {
    blockPatches.push({ action: 'add', blockType: 'pricing', details: 'payments' })
    moduleAdds = ['payments']
    changes.push('pricing section')
    humanChanges.push('Agregué sección de pagos')
    affectedAreas.push('Payments', 'Modules')
  } else if (/\b(auth|login|signup|sesi[oó]n)\b/.test(cmd)) {
    const auth = authSetup()
    moduleAdds = auth.modules
    envVarAdds = auth.envVars.map((e) => ({
      key: e.key,
      description: e.description,
      simpleExplanation: e.simpleExplanation,
      category: e.category,
    }))
    externalSetupAdds = auth.externalSetup.map((e) => ({
      title: e.title,
      simpleExplanation: e.simpleExplanation,
      whyNeeded: e.whyNeeded,
      category: e.category,
    }))
    blockPatches.push({ action: 'add', blockType: 'auth', details: 'auth' })
    changes.push('auth module', 'login page')
    humanChanges.push('Agregué login y registro')
    affectedAreas.push('Auth', 'Modules', 'Env')
    fileWrites = [
      { path: 'src/pages/LoginPage.tsx', content: `// Login page stub for ${buildName}\nexport function LoginPage() { return null }\n` },
    ]
  } else if (/\b(admin|dashboard|panel)\b/.test(cmd)) {
    blockPatches.push({ action: 'add', blockType: 'admin', details: 'admin' })
    moduleAdds = ['admin']
    changes.push('admin dashboard')
    humanChanges.push('Agregué panel de admin')
    affectedAreas.push('Admin', 'Modules')
  } else if (/\b(blue|azul|color|button|bot[oó]n|cta)\b/.test(cmd)) {
    themePatch = { accentColor: '#3b82f6', buttonStyle: 'glow' }
    changes.push('theme.accentColor', 'theme.buttonStyle')
    humanChanges.push('Cambié el botón principal a azul')
    affectedAreas.push('Theme', 'UI', 'Components')
  } else if (/\b(mobile|responsive|celular)\b/.test(cmd)) {
    changes.push('mobile layout fix')
    humanChanges.push('Arreglé el layout en mobile')
    affectedAreas.push('UI', 'Components')
    blockPatches.push({ action: 'fix', details: 'mobile' })
  } else if (/\b(landing|hero|feature)\b/.test(cmd)) {
    blockPatches.push({ action: 'add', blockType: 'hero', details: 'landing' })
    blockPatches.push({ action: 'add', blockType: 'features', details: 'features' })
    changes.push('hero', 'features')
    humanChanges.push('Agregué hero y sección de features')
    affectedAreas.push('Home page', 'Components')
  } else if (/\b(blocking|bloquea|launch|lanzar|qu[eé] falta)\b/.test(cmd)) {
    const blockers = studio.launchBlockers.filter((b) => !b.resolved)
    const msg = blockers.length
      ? `Tenés ${blockers.length} bloqueador(es) antes de lanzar`
      : 'No hay bloqueadores críticos — podés avanzar'
    changes.push(msg)
    humanChanges.push(msg)
    affectedAreas.push('Env', 'Modules')
  } else if (/\b(error|fix|arregl)\b/.test(cmd)) {
    changes.push('error fix')
    humanChanges.push('Corregí el error en el preview')
    affectedAreas.push('UI')
    blockPatches.push({ action: 'fix', details: 'error fix' })
  } else {
    blockPatches.push({ action: 'add', blockType: 'features', details: prompt.slice(0, 80) })
    changes.push(`feature: ${prompt.slice(0, 80)}`)
    humanChanges.push(`Actualicé la app: ${prompt.slice(0, 80)}`)
    affectedAreas.push('Components')
  }

  if (!humanChanges.length) humanChanges.push(...changes)

  const nextSteps = nextStepsAfterApply(
    !studio.gitStatus.synced,
    studio.launchBlockers.filter((b) => !b.resolved).length,
    moduleAdds ?? studio.modules,
  )

  return {
    understanding: `Revisé tu proyecto (${affectedFiles.length} archivo(s) afectado(s)). ${humanChanges[0] ?? changes[0]}.`,
    changes,
    humanChanges,
    affectedAreas: [...new Set(affectedAreas)],
    affectedFiles,
    themePatch,
    blockPatches,
    moduleAdds,
    envVarAdds,
    externalSetupAdds,
    launchBlockerAdds,
    fileWrites,
    nextSteps,
  }
}

export function applyBuildAgentPlan(
  studio: StudioState,
  plan: BuildAgentPlan,
  command: string,
  buildName: string,
): ApplyPlanResult {
  const designPlan = plan.designPlan ?? buildPlanFromPrompt(command, buildName, studio)
  return applyDesignPlan(studio, designPlan, command, buildName)
}
