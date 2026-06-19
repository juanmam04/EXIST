import type { Build } from '../../types/build'
import type { GeneratedApp, StudioChange, StudioMessage, StudioProposal, StudioState } from '../../types/studio'
import type { BuildContext } from '../buildStudio/types'
import { buildContextFromBuild } from '../buildStudio/types'
import {
  generateEnvVars,
  generateExternalRequirements,
} from '../buildStudioService'
import { buildAgentResponse, buildCommandSuggestions, ignoreAckResponse } from '../buildStudio/chatResponses'
import { formatLaunchBlockersMessage } from '../buildStudio/launchBlockers'
import { proposeFromIntent } from '../buildStudio/intentEngine'
import * as projectFiles from '../projectFiles/projectFileService'
import { generateScaffold } from '../projectFiles/projectTemplates'
import { refreshPreviewFromFiles, inspectAppConfig } from '../preview/previewRuntime'
import { ensurePreviewScaffold } from '../preview/previewScaffold'
import { createBuildPlan, professionalImprovementChanges } from './buildPlans'
import { classifyPrompt, normalizeIntent, toEngineIntent } from './intentNormalizer'
import { resolvePreviewTargetScreen } from '../../lib/resolvePreviewTargetScreen'
import { resolvePromptWithContext } from '../../lib/studioConversationContext'
import { handleBuilderMessage } from '../builderCore/builderCore'
import type {
  BuildPlan,
  EngineApplyResult,
  EnginePromptResult,
  GitChangeSet,
  ProjectInspection,
} from './types'

function uid(): string {
  return crypto.randomUUID()
}

export function ensureProjectFiles(buildId: string, ctx: BuildContext): void {
  if (projectFiles.listFiles(buildId).length > 0) return
  const scaffold = generateScaffold(ctx)
  projectFiles.bulkWriteFiles(buildId, scaffold, 'system')
}

export function inspectProject(buildId: string): ProjectInspection {
  const paths = projectFiles.listFiles(buildId).map((f) => f.path)
  const config = inspectAppConfig(buildId)
  return {
    fileCount: paths.length,
    paths,
    hasAppConfig: paths.includes('src/config/appConfig.ts'),
    hasHome: paths.includes('src/pages/Home.tsx'),
    configAccentColor: config?.theme.accentColor,
  }
}

export function planToProposal(plan: BuildPlan, ctx: BuildContext): StudioProposal {
  const proposal = proposeFromIntent(
    plan.intent as StudioProposal['intent'],
    plan.command,
    ctx,
    plan.language,
    plan.accentColor || plan.backgroundColor || plan.screen
      ? {
          ...(plan.accentColor ? { accentColor: plan.accentColor } : {}),
          ...(plan.backgroundColor ? { backgroundColor: plan.backgroundColor } : {}),
          ...(plan.screen ? { screen: plan.screen } : {}),
        }
      : undefined,
  )
  const base = proposal ?? {
    understanding: plan.summary,
    proposedChanges: [],
    impact: {},
    changes: [],
    requiresConfirmation: plan.requiresConfirmation,
    canAutoApply: plan.canAutoApply,
    command: plan.command,
    intent: plan.intent as StudioProposal['intent'],
    language: plan.language,
    readOnly: plan.readOnly,
  }
  return {
    ...base,
    understanding: plan.summary || base.understanding,
    proposedChanges: plan.fileOperations.map((f) => f.description),
    impact: Object.fromEntries(plan.affectedAreas.map((a) => [a, [plan.title]])) as StudioProposal['impact'],
    changes: plan.fileOperations.map((f) => ({
      id: uid(),
      label: f.description,
      area: plan.affectedAreas[0] ?? 'UI',
      status: 'applied' as const,
      filePath: f.path,
    })),
    requiresConfirmation: plan.requiresConfirmation,
    canAutoApply: plan.canAutoApply,
    readOnly: plan.readOnly,
    accentColor: plan.accentColor,
    backgroundColor: plan.backgroundColor,
    screen: plan.screen,
    enginePlanId: plan.id,
  }
}

export interface StudioPromptContext {
  previewRoute?: string
  pageIds?: string[]
  build?: Build
  studio?: Pick<
    StudioState,
    | 'previewRoute'
    | 'appState'
    | 'versions'
    | 'messages'
    | 'githubConnection'
    | 'buildMode'
    | 'gitSync'
    | 'previewContext'
    | 'conversationMemory'
  >
}

export function handleBuildPrompt(
  buildId: string,
  prompt: string,
  ctx: BuildContext,
  recentMessages: StudioMessage[] = [],
  studioContext?: StudioPromptContext,
): EnginePromptResult {
  const build = studioContext?.build
  const studio = studioContext?.studio

  if (build && studio) {
    const result = handleBuilderMessage({
      buildId,
      message: prompt,
      build,
      studio: {
        ...studio,
        previewRoute: studioContext?.previewRoute ?? studio.previewRoute,
      },
      recentMessages,
    })

    if (result.type === 'proposed_change' && result.plan) {
      return { outcome: 'proposed', message: result.assistantMessage, plan: result.plan }
    }
    if (result.type === 'clarification_needed') {
      return { outcome: 'clarification', message: result.assistantMessage, suggestions: result.suggestions }
    }
    if (result.type === 'data_detected') {
      return { outcome: 'data_detected', message: result.assistantMessage, suggestions: result.suggestions }
    }
    if (result.readOnly || (result.type === 'informational_answer' && result.plan)) {
      return { outcome: 'read_only', message: result.assistantMessage, plan: result.plan }
    }
    if (result.type === 'informational_answer' && result.intent === 'blocking_launch') {
      return { outcome: 'read_only', message: result.assistantMessage }
    }
    return { outcome: 'info', message: result.assistantMessage, suggestions: result.suggestions }
  }

  ensureProjectFiles(buildId, ctx)

  const resolved = resolvePromptWithContext(prompt, recentMessages)
  const effectivePrompt = resolved.text

  const classified = classifyPrompt(effectivePrompt, recentMessages)
  const normalized = normalizeIntent(effectivePrompt)
  const engineIntent = toEngineIntent(classified, normalized)

  const contextPrefix =
    resolved.fromContext && resolved.ack
      ? classified.language === 'es'
        ? `Entendí — ${resolved.ack}. `
        : `Got it — ${resolved.ack}. `
      : ''

  if (/\b(ignorar|ignore)\b/i.test(prompt)) {
    const res = ignoreAckResponse(classified.language)
    return { outcome: 'info', message: res.content, suggestions: res.suggestions }
  }

  const agentResponse = buildAgentResponse(classified)
  if (agentResponse) {
    return {
      outcome: agentResponse.outcome === 'data_detected' ? 'data_detected' : agentResponse.outcome === 'clarification' ? 'clarification' : 'info',
      message: agentResponse.content,
      suggestions: agentResponse.suggestions,
    }
  }

  if (engineIntent === 'unknown' || engineIntent === 'unclear') {
    const fallback = buildAgentResponse({ ...classified, category: 'unsupported' })!
    return {
      outcome: 'clarification',
      message: fallback.content,
      suggestions: fallback.suggestions,
    }
  }

  if (engineIntent === 'blocking_launch') {
    return {
      outcome: 'read_only',
      message: '', // filled by caller with studio state
    }
  }

  let finalIntent = engineIntent
  if (engineIntent === 'improve_current_page_professionally') {
    const inspection = inspectProject(buildId)
    if (!inspection.hasHome && inspection.fileCount === 0) {
      finalIntent = 'generate_mvp'
    }
  }

  const planParams = {
    ...normalized.params,
    ...(finalIntent === 'improve_current_page_professionally'
      ? {
          screen: resolvePreviewTargetScreen(
            studioContext?.previewRoute,
            studioContext?.pageIds,
            normalized.params?.screen,
          ),
          previewRoute: studioContext?.previewRoute,
          pageIds: studioContext?.pageIds,
        }
      : {}),
  }

  const plan = createBuildPlan(buildId, finalIntent, effectivePrompt, ctx, normalized.language, planParams)
  if (!plan) {
    return {
      outcome: 'clarification',
      message: normalized.language === 'es'
        ? 'No pude convertir eso en cambios de archivos todavía. Probá una de estas acciones:'
        : "I couldn't turn that into file changes yet. Try one of these:",
      suggestions: buildCommandSuggestions(normalized.language),
    }
  }

  if (plan.readOnly) {
    return { outcome: 'read_only', message: contextPrefix + plan.summary, plan }
  }

  return {
    outcome: 'proposed',
    message: contextPrefix + plan.summary,
    plan,
  }
}

export function applyBuildPlan(
  buildId: string,
  plan: BuildPlan,
  ctx: BuildContext,
  versionId: string,
): EngineApplyResult {
  const changedFiles: string[] = []

  for (const fileOp of plan.fileOperations) {
    if (fileOp.type === 'delete') {
      projectFiles.deleteFile(buildId, fileOp.path)
      changedFiles.push(fileOp.path)
    } else {
      projectFiles.writeFile(buildId, fileOp.path, fileOp.afterContent, 'exist', versionId)
      changedFiles.push(fileOp.path)
    }
  }

  ensurePreviewScaffold(buildId, ctx)

  const snapshot = projectFiles.snapshotFiles(buildId, plan.title, plan.command, versionId)
  const appState = refreshPreviewFromFiles(buildId, ctx)
  const envVars = generateEnvVars(appState)
  const externalSetup = generateExternalRequirements(appState)

  const changes =
    plan.intent === 'improve_current_page_professionally'
      ? professionalImprovementChanges(plan, changedFiles)
      : plan.intent === 'add_interactive_background'
        ? [
            {
              label: plan.language === 'es' ? 'Fondo interactivo premium' : 'Premium interactive background',
              area: 'UI' as const,
              filePath: changedFiles.find((p) => p.includes('/pages/')) ?? 'src/styles.css',
            },
            {
              label: plan.language === 'es' ? 'Grid sutil y glow azul' : 'Subtle grid and blue glow',
              area: 'UI' as const,
              filePath: 'src/styles.css',
            },
          ]
      : plan.fileOperations.map((f) => ({
          label: f.description,
          area: plan.affectedAreas[0] ?? ('UI' as const),
          filePath: f.path,
        }))

  const humanSummary = plan.fileOperations.map((f) => {
    const short = f.path.replace('src/', '')
    return f.type === 'create' ? `Created ${short}` : `Updated ${short}`
  })

  return {
    applied: changedFiles.length > 0 || plan.readOnly === false,
    changedFiles,
    plan,
    appState,
    envVars,
    externalSetup,
    changes,
    snapshotId: snapshot.id,
    humanSummary,
  }
}

export function updateStudioFromProject(buildId: string, ctx: BuildContext): Pick<StudioState, 'appState' | 'previewRoute'> {
  const appState = refreshPreviewFromFiles(buildId, ctx)
  return {
    appState,
    previewRoute: appState.pages[0]?.id ?? 'home',
  }
}

export function restoreProjectVersion(buildId: string, versionId: string, ctx: BuildContext): GeneratedApp | null {
  const snapshot = projectFiles.getSnapshotByVersionId(buildId, versionId)
  if (!snapshot) return null
  projectFiles.restoreFileSnapshot(buildId, snapshot)
  return refreshPreviewFromFiles(buildId, ctx)
}

export function createEngineVersionMeta(
  plan: BuildPlan,
  result: EngineApplyResult,
  _versionNumber: number,
): {
  changes: StudioChange[]
  summary: string
  changedFiles: string[]
  fileSnapshotId: string
  intent: string
} {
  const changes: StudioChange[] = result.changes.map((c) => ({
    id: uid(),
    label: c.label,
    area: c.area,
    status: 'applied',
    filePath: c.filePath,
    createdAt: new Date().toISOString(),
  }))

  return {
    changes,
    summary: result.humanSummary.join(' · '),
    changedFiles: result.changedFiles,
    fileSnapshotId: result.snapshotId,
    intent: plan.intent,
  }
}

export function getEngineLaunchBlockers(
  buildId: string,
  studio: StudioState,
  ctx: BuildContext,
  language: 'es' | 'en',
): string {
  ensureProjectFiles(buildId, ctx)
  const inspection = inspectProject(buildId)
  let msg = formatLaunchBlockersMessage(studio, language)

  if (!inspection.hasAppConfig) {
    msg += language === 'es' ? '\n· Falta la configuración del producto' : '\n· Product configuration is missing'
  }
  if (!inspection.hasHome) {
    msg += language === 'es' ? '\n· Falta página Home' : '\n· Missing Home page'
  }
  const config = inspectAppConfig(buildId)
  if (config?.modules.admin && !config.modules.auth) {
    msg += language === 'es' ? '\n· Admin habilitado pero auth falta' : '\n· Admin enabled but auth missing'
  }
  if (config?.modules.payments) {
    const missingPay = studio.envVars.filter((v) => v.required && v.status === 'missing' && (v.provider === 'mercadopago' || v.provider === 'stripe'))
    if (missingPay.length) {
      msg += language === 'es'
        ? `\n· Claves de pago faltantes: ${missingPay.map((v) => v.name).join(', ')}`
        : `\n· Missing payment keys: ${missingPay.map((v) => v.name).join(', ')}`
    }
  }

  return msg
}

export function prepareGitChangeSet(
  _buildId: string,
  version: { id: string; command: string; changes: StudioChange[]; number: number },
  planIntent: string,
  envNames: string[],
  externalNames: string[],
): GitChangeSet {
  const changedFiles = version.changes
    .map((c) => c.filePath)
    .filter((p): p is string => Boolean(p))

  const fileList = changedFiles.length
    ? changedFiles.map((f) => `- \`${f}\``).join('\n')
    : '- (no file paths recorded)'

  return {
    versionId: version.id,
    command: version.command,
    intent: planIntent as GitChangeSet['intent'],
    changedFiles,
    commitMessage: `exist: v${version.number} — ${version.command.slice(0, 72)}`,
    prBody: [
      `## EXIST Build Studio (mock PR)`,
      ``,
      `**Command:** ${version.command}`,
      `**Intent:** ${planIntent}`,
      ``,
      `### Changed files`,
      fileList,
      ``,
      `### Env required`,
      envNames.length ? envNames.map((e) => `- ${e}`).join('\n') : '- none',
      ``,
      `### External setup`,
      externalNames.length ? externalNames.map((e) => `- ${e}`).join('\n') : '- none',
      ``,
      `_GitHub sync is not connected yet. This is a simulated PR flow._`,
    ].join('\n'),
  }
}

export function initBuildEngine(build: Build): void {
  const ctx = buildContextFromBuild(build)
  ensureProjectFiles(build.id, ctx)
}

export function validateProject(buildId: string): { ok: boolean; issues: string[] } {
  const issues: string[] = []
  const inspection = inspectProject(buildId)
  if (!inspection.hasAppConfig) issues.push('Missing src/config/appConfig.ts')
  if (!inspection.hasHome) issues.push('Missing src/pages/Home.tsx')
  return { ok: issues.length === 0, issues }
}
