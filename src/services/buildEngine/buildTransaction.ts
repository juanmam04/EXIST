import type {
  ExternalSetupItem,
  GeneratedApp,
  LaunchReadinessItem,
  StudioChange,
  StudioEnvVar,
  StudioMessageResult,
} from '../../types/studio'
import { appStateEquals } from '../buildStudio/appStateUtils'
import * as projectFiles from '../projectFiles/projectFileService'
import type { BuildPlan, EngineApplyResult } from './types'
import { alreadyProfessionalSuggestions } from '../../lib/professionalPageState'

export type BuildTransactionStatus = 'planned' | 'applying' | 'applied' | 'failed' | 'no_op'

export interface BuildVerification {
  filesChanged: boolean
  appStateChanged: boolean
  previewChanged: boolean
  versionCreated: boolean
  envChanged: boolean
  externalSetupChanged: boolean
  launchReadinessChanged: boolean
  hasRealEffect: boolean
  reasonIfNoEffect?: string
}

export interface TransactionSnapshot {
  fileFingerprints: Record<string, string>
  filePaths: string[]
  appState: GeneratedApp
  previewRoute: string
  envVars: StudioEnvVar[]
  externalSetup: ExternalSetupItem[]
  launchReadiness: LaunchReadinessItem[]
  versionCount: number
}

export interface BuildTransaction {
  id: string
  buildId: string
  userCommand: string
  intent: string
  target?: string
  status: BuildTransactionStatus
  startedAt: string
  completedAt?: string
  beforeSnapshot: TransactionSnapshot
  afterSnapshot?: TransactionSnapshot
  changedFiles: string[]
  changedStateKeys: string[]
  changedPreviewRoutes: string[]
  changes: StudioChange[]
  versionId?: string
  errors: string[]
  verification?: BuildVerification
}

export interface BuildTransactionSummary {
  status: 'applied' | 'no_op' | 'failed'
  filesChanged: number
  previewChanged: boolean
  versionCreated: boolean
  gitStatus?: string
  reasonIfNoEffect?: string
  suggestedCommands?: { id: string; label: string; command: string }[]
}

const VISUAL_INTENTS = new Set([
  'generate_mvp',
  'improve_design',
  'improve_screen_design',
  'change_design_variant',
  'improve_current_page_professionally',
  'add_interactive_background',
  'change_primary_button_color',
  'change_accent_color',
  'change_background_color',
  'llm_agent',
])

function uid(): string {
  return crypto.randomUUID()
}

function fingerprintFiles(buildId: string): Record<string, string> {
  const map: Record<string, string> = {}
  for (const f of projectFiles.listFiles(buildId)) {
    map[f.path] = f.content
  }
  return map
}

function diffFilePaths(before: Record<string, string>, after: Record<string, string>): string[] {
  const changed: string[] = []
  const paths = new Set([...Object.keys(before), ...Object.keys(after)])
  for (const path of paths) {
    if (before[path] !== after[path]) changed.push(path)
  }
  return changed.sort()
}

export function captureTransactionSnapshot(input: {
  buildId: string
  appState: GeneratedApp
  previewRoute: string
  envVars: StudioEnvVar[]
  externalSetup: ExternalSetupItem[]
  launchReadiness: LaunchReadinessItem[]
  versionCount: number
}): TransactionSnapshot {
  const fileFingerprints = fingerprintFiles(input.buildId)
  return {
    fileFingerprints,
    filePaths: Object.keys(fileFingerprints).sort(),
    appState: input.appState,
    previewRoute: input.previewRoute,
    envVars: input.envVars,
    externalSetup: input.externalSetup,
    launchReadiness: input.launchReadiness,
    versionCount: input.versionCount,
  }
}

export function diffStateKeys(before: GeneratedApp, after: GeneratedApp): string[] {
  const keys: string[] = []
  if (before.productType !== after.productType) keys.push('productType')
  if (JSON.stringify(before.theme) !== JSON.stringify(after.theme)) keys.push('theme')
  if (JSON.stringify(before.copy) !== JSON.stringify(after.copy)) keys.push('copy')
  if (JSON.stringify(before.pages) !== JSON.stringify(after.pages)) keys.push('pages')
  if (JSON.stringify(before.modules) !== JSON.stringify(after.modules)) keys.push('modules')
  if (JSON.stringify(before.dataModel) !== JSON.stringify(after.dataModel)) keys.push('dataModel')
  return keys
}

export function restoreFilesFromSnapshot(buildId: string, snapshot: TransactionSnapshot): void {
  const current = fingerprintFiles(buildId)
  for (const path of Object.keys(current)) {
    if (!(path in snapshot.fileFingerprints)) {
      projectFiles.deleteFile(buildId, path)
    }
  }
  for (const [path, content] of Object.entries(snapshot.fileFingerprints)) {
    projectFiles.writeFile(buildId, path, content, 'system')
  }
}

export function verifyBuildTransaction(
  before: TransactionSnapshot,
  after: TransactionSnapshot,
  plan: BuildPlan,
  applyResult: EngineApplyResult,
): BuildVerification {
  const fileDiff = diffFilePaths(before.fileFingerprints, after.fileFingerprints)
  const filesChanged = fileDiff.length > 0
  const routeChanged = before.previewRoute !== after.previewRoute
  const appStateChanged = !appStateEquals(before.appState, after.appState)
  const previewChanged = appStateChanged || routeChanged
  const envChanged = JSON.stringify(before.envVars) !== JSON.stringify(after.envVars)
  const externalSetupChanged = JSON.stringify(before.externalSetup) !== JSON.stringify(after.externalSetup)
  const launchReadinessChanged = JSON.stringify(before.launchReadiness) !== JSON.stringify(after.launchReadiness)

  const baseEffect =
    filesChanged ||
    appStateChanged ||
    routeChanged ||
    envChanged ||
    externalSetupChanged ||
    launchReadinessChanged

  let hasRealEffect = baseEffect
  let reasonIfNoEffect: string | undefined

  if (!baseEffect) {
    hasRealEffect = false
    const alreadyPremium =
      (plan.intent === 'improve_current_page_professionally' ||
        plan.intent === 'improve_design' ||
        plan.intent === 'improve_screen_design') &&
      !filesChanged
    reasonIfNoEffect = alreadyPremium
      ? plan.language === 'es'
        ? 'El diseño premium ya estaba aplicado en esta pantalla.'
        : 'Premium design was already applied on this screen.'
      : plan.language === 'es'
        ? 'No se detectó ningún cambio en archivos, estado, preview ni requisitos.'
        : 'No changes detected in files, state, preview, or requirements.'
  } else if (plan.intent === 'improve_screen_design' && plan.screen === 'login') {
    const loginPage = after.appState.pages.find((p) => p.id === 'login')
    const loginFileChanged = fileDiff.some((p) => p.includes('Login.tsx'))
    if (!loginFileChanged && loginPage?.layout !== 'premium_login') {
      hasRealEffect = false
      reasonIfNoEffect =
        plan.language === 'es'
          ? 'El login no cambió en archivos ni en la preview.'
          : 'Login did not change in files or preview.'
    }
  } else if (VISUAL_INTENTS.has(plan.intent) && !previewChanged && !filesChanged) {
    hasRealEffect = false
    reasonIfNoEffect =
      plan.language === 'es'
        ? 'El comando era visual pero la preview no cambió.'
        : 'This was a visual command but the preview did not change.'
  } else if (applyResult.changedFiles.length === 0 && !filesChanged && !appStateChanged) {
    hasRealEffect = false
    reasonIfNoEffect =
      plan.language === 'es'
        ? 'El plan no produjo diferencias reales en el proyecto.'
        : 'The plan did not produce real project differences.'
  }

  return {
    filesChanged,
    appStateChanged,
    previewChanged,
    versionCreated: false,
    envChanged,
    externalSetupChanged,
    launchReadinessChanged,
    hasRealEffect,
    reasonIfNoEffect,
  }
}

export function createBuildTransaction(input: {
  buildId: string
  userCommand: string
  intent: string
  target?: string
  beforeSnapshot: TransactionSnapshot
}): BuildTransaction {
  return {
    id: uid(),
    buildId: input.buildId,
    userCommand: input.userCommand,
    intent: input.intent,
    target: input.target,
    status: 'planned',
    startedAt: new Date().toISOString(),
    beforeSnapshot: input.beforeSnapshot,
    changedFiles: [],
    changedStateKeys: [],
    changedPreviewRoutes: [],
    changes: [],
    errors: [],
  }
}

export function finalizeBuildTransaction(
  tx: BuildTransaction,
  afterSnapshot: TransactionSnapshot,
  plan: BuildPlan,
  applyResult: EngineApplyResult,
  versionId?: string,
): BuildTransaction {
  const verification = verifyBuildTransaction(tx.beforeSnapshot, afterSnapshot, plan, applyResult)
  const fileDiff = diffFilePaths(tx.beforeSnapshot.fileFingerprints, afterSnapshot.fileFingerprints)
  const stateKeys = diffStateKeys(tx.beforeSnapshot.appState, afterSnapshot.appState)
  const routeChanges =
    tx.beforeSnapshot.previewRoute !== afterSnapshot.previewRoute
      ? [afterSnapshot.previewRoute]
      : []

  if (!verification.hasRealEffect) {
    return {
      ...tx,
      status: 'no_op',
      completedAt: new Date().toISOString(),
      afterSnapshot,
      changedFiles: fileDiff,
      changedStateKeys: stateKeys,
      changedPreviewRoutes: routeChanges,
      verification,
      errors: verification.reasonIfNoEffect ? [verification.reasonIfNoEffect] : [],
    }
  }

  return {
    ...tx,
    status: 'applied',
    completedAt: new Date().toISOString(),
    afterSnapshot,
    changedFiles: fileDiff.length ? fileDiff : applyResult.changedFiles,
    changedStateKeys: stateKeys,
    changedPreviewRoutes: routeChanges,
    versionId,
    verification: { ...verification, versionCreated: Boolean(versionId), hasRealEffect: true },
  }
}

export function noOpRecoverySuggestions(lang: 'es' | 'en', plan?: BuildPlan) {
  if (
    plan?.intent === 'improve_current_page_professionally' ||
    plan?.intent === 'improve_design' ||
    plan?.intent === 'improve_screen_design'
  ) {
    return alreadyProfessionalSuggestions(lang)
  }
  return lang === 'es'
    ? [
        { id: 'mvp', label: 'Generar MVP', command: 'haceme la app' },
        { id: 'improve', label: 'Mejorar página actual', command: 'mejorame toda la pagina, que sea profesional' },
        { id: 'bg', label: 'Fondo interactivo', command: 'ponele un fondo interactivo' },
      ]
    : [
        { id: 'mvp', label: 'Generate MVP', command: 'build the app' },
        { id: 'improve', label: 'Improve current page', command: 'make the whole page professional' },
        { id: 'bg', label: 'Interactive background', command: 'add an interactive background' },
      ]
}

export function honestNoOpMessage(lang: 'es' | 'en', reason?: string): string {
  const base =
    lang === 'es'
      ? 'No pude aplicar un cambio real todavía. No voy a crear una versión falsa.'
      : "I couldn't apply a real change yet. I won't create a fake version."
  if (reason) return `${base}\n\n${reason}`
  return base
}

export function buildTransactionSummary(
  tx: BuildTransaction,
  lang: 'es' | 'en',
  gitConnected: boolean,
  plan?: BuildPlan,
): BuildTransactionSummary {
  const v = tx.verification
  if (tx.status === 'applied' && v?.hasRealEffect) {
    return {
      status: 'applied',
      filesChanged: tx.changedFiles.length,
      previewChanged: Boolean(v.previewChanged),
      versionCreated: Boolean(tx.versionId),
      gitStatus: gitConnected
        ? lang === 'es'
          ? 'GitHub: sin sincronizar'
          : 'GitHub: unsynced'
        : lang === 'es'
          ? 'Preview en EXIST'
          : 'EXIST preview only',
    }
  }
  if (tx.status === 'failed') {
    return {
      status: 'failed',
      filesChanged: 0,
      previewChanged: false,
      versionCreated: false,
      reasonIfNoEffect: tx.errors[0],
      suggestedCommands: noOpRecoverySuggestions(lang, plan),
    }
  }
  return {
    status: 'no_op',
    filesChanged: tx.changedFiles.length,
    previewChanged: Boolean(v?.previewChanged),
    versionCreated: false,
    reasonIfNoEffect: v?.reasonIfNoEffect ?? tx.errors[0],
    suggestedCommands: noOpRecoverySuggestions(lang, plan),
  }
}

export function buildTransactionMessageResult(input: {
  tx: BuildTransaction
  plan: BuildPlan
  lang: 'es' | 'en'
  gitConnected: boolean
  appliedSummary?: string
  changeBullets?: string[]
  versionNumber?: number
}): StudioMessageResult {
  const summary = buildTransactionSummary(input.tx, input.lang, input.gitConnected, input.plan)

  if (summary.status === 'applied' && input.appliedSummary) {
    return {
      summary: input.appliedSummary,
      changeBullets: input.changeBullets ?? [],
      versionLine:
        input.versionNumber != null
          ? input.lang === 'es'
            ? `Versión v${input.versionNumber} creada.`
            : `Version v${input.versionNumber} created.`
          : undefined,
      statusLine: summary.gitStatus,
      transaction: summary,
    }
  }

  return {
    summary: honestNoOpMessage(input.lang, summary.reasonIfNoEffect),
    changeBullets:
      input.lang === 'es'
        ? [
            'No se cambiaron archivos de forma verificable',
            'La preview no cambió',
            'No se creó versión',
          ]
        : ['No verified file changes', 'Preview did not change', 'No version created'],
    transaction: summary,
  }
}

export interface ApplyTransactionResult {
  transaction: BuildTransaction
  applyResult: EngineApplyResult | null
  rolledBack: boolean
  appState: GeneratedApp
}

export function completeApplyTransaction(input: {
  transaction: BuildTransaction
  plan: BuildPlan
  applyResult: EngineApplyResult
  afterSnapshot: TransactionSnapshot
  versionId: string
}): ApplyTransactionResult {
  const tx = finalizeBuildTransaction(
    { ...input.transaction, status: 'applying' },
    input.afterSnapshot,
    input.plan,
    input.applyResult,
    input.versionId,
  )

  if (!tx.verification?.hasRealEffect) {
    restoreFilesFromSnapshot(input.transaction.buildId, input.transaction.beforeSnapshot)
    return {
      transaction: tx,
      applyResult: input.applyResult,
      rolledBack: true,
      appState: input.transaction.beforeSnapshot.appState,
    }
  }

  return {
    transaction: tx,
    applyResult: input.applyResult,
    rolledBack: false,
    appState: input.applyResult.appState,
  }
}
