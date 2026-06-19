import type { GeneratedApp, StudioState } from '../../types/studio'
import { appStateEquals } from '../buildStudio/appStateUtils'
import {
  applyBuildPlan,
  ensureProjectFiles,
  getEngineLaunchBlockers,
  inspectProject,
  planToProposal,
} from '../buildEngine/buildEngine'
import { createBuildPlan } from '../buildEngine/buildPlans'
import { classifyPrompt } from '../buildEngine/intentNormalizer'
import { normalizeStudioIntent } from '../buildStudio/intentNormalizer'
import { buildAgentResponse, buildCommandSuggestions, ignoreAckResponse } from '../buildStudio/chatResponses'
import { detectInputLanguage } from '../../lib/detectLanguage'
import { resolvePromptWithContext } from '../../lib/studioConversationContext'
import { resolveConversationThread } from '../../lib/conversationThread'
import {
  buildChallengeLastApplyResponse,
  buildSummarizeThreadResponse,
} from '../buildStudio/conversationThreadResponses'
import { enrichedBuildContext } from './productBrain'
import { assembleBuilderContext } from './buildContext'
import { resolveBuilderIntent, resolveBuilderTarget } from './intentResolver'
import { buildActivitySteps, planSummaryFromContext } from './activity'
import { buildAppliedAssistantMessage, buildProposedAssistantMessage } from './responses'
import {
  alreadyProfessionalDesignMessage,
  alreadyProfessionalSuggestions,
  isScreenAlreadyProfessional,
  resolveNextDesignUpgrade,
} from '../../lib/professionalPageState'
import { resolvePreviewTargetScreen } from '../../lib/resolvePreviewTargetScreen'
import type { BuilderApplyInput, BuilderApplyResult, BuilderMessageInput, BuilderResult } from './types'

export function handleBuilderMessage(input: BuilderMessageInput): BuilderResult {
  const { buildId, message, build, studio } = input
  const recentMessages = input.recentMessages ?? studio.messages
  const ctx = enrichedBuildContext(build)
  const context = assembleBuilderContext(buildId, build, studio, recentMessages)

  ensureProjectFiles(buildId, ctx)

  const lang = detectInputLanguage(message) === 'es' ? 'es' : 'en'
  const thread = resolveConversationThread(message, recentMessages)
  if (thread.kind === 'summarize_last') {
    const assistantMessage = buildSummarizeThreadResponse({
      buildName: build.name,
      messages: recentMessages,
      versions: studio.versions,
      lang,
    })
    return {
      type: 'informational_answer',
      language: lang,
      intent: 'summarize_changes',
      summary: assistantMessage,
      assistantMessage,
    }
  }
  if (thread.kind === 'challenge_last_apply') {
    const res = buildChallengeLastApplyResponse({
      buildName: build.name,
      messages: recentMessages,
      versions: studio.versions,
      lang,
    })
    return {
      type: 'informational_answer',
      language: lang,
      summary: res.content,
      assistantMessage: res.content,
      suggestions: res.suggestions,
      actions: res.suggestions.map((s) => ({ id: s.id, label: s.label, command: s.command })),
    }
  }

  const threadResolved =
    thread.kind === 'refine_last_command' && thread.command
      ? { text: thread.command, fromContext: true, ack: thread.ack }
      : null

  const resolved = threadResolved ?? resolvePromptWithContext(message, recentMessages)
  const effectivePrompt = resolved.text
  const classified = classifyPrompt(effectivePrompt, recentMessages)
  const normalized = normalizeStudioIntent(effectivePrompt, {
    preview: studio.previewContext,
    memory: studio.conversationMemory,
    hasProjectFiles: context.hasProjectFiles,
  })
  const responseLang = classified.language === 'es' ? 'es' : 'en'

  const contextPrefix =
    resolved.fromContext && resolved.ack
      ? responseLang === 'es'
        ? `Entendí — ${resolved.ack}. `
        : `Got it — ${resolved.ack}. `
      : ''

  if (/\b(ignorar|ignore)\b/i.test(message)) {
    const res = ignoreAckResponse(responseLang)
    return {
      type: 'informational_answer',
      language: responseLang,
      summary: res.content,
      assistantMessage: res.content,
      suggestions: res.suggestions,
    }
  }

  if (normalized.intent === 'summarize_changes') {
    const assistantMessage = buildSummarizeThreadResponse({
      buildName: build.name,
      messages: recentMessages,
      versions: studio.versions,
      lang,
    })
    return {
      type: 'informational_answer',
      language: lang,
      intent: 'summarize_changes',
      summary: assistantMessage,
      assistantMessage,
    }
  }

  const agentResponse = buildAgentResponse(classified)
  if (agentResponse) {
    const type =
      agentResponse.outcome === 'data_detected'
        ? 'data_detected'
        : agentResponse.outcome === 'clarification'
          ? 'clarification_needed'
          : 'informational_answer'
    return {
      type,
      language: lang,
      summary: agentResponse.content,
      assistantMessage: agentResponse.content,
      suggestions: agentResponse.suggestions,
      actions: agentResponse.suggestions?.map((s) => ({ id: s.id, label: s.label, command: s.command })),
    }
  }

  const { intent: resolvedIntent, params } = resolveBuilderIntent(classified, normalized, context)

  let intent = resolvedIntent
  let designPrefix = ''

  const designScreen = resolvePreviewTargetScreen(
    context.previewRoute,
    context.pageIds,
    params.screen,
  )

  if (intent === 'improve_current_page_professionally' || intent === 'improve_design') {
    const upgrade = resolveNextDesignUpgrade(buildId, designScreen, context.studio.appState)
    if (upgrade) {
      intent = upgrade.intent
      params.screen = upgrade.screen
      params.previewRoute = context.previewRoute
      params.pageIds = context.pageIds
      designPrefix = `${lang === 'es' ? upgrade.note.es : upgrade.note.en} `
    } else if (isScreenAlreadyProfessional(buildId, designScreen, context.studio.appState)) {
      const assistantMessage = alreadyProfessionalDesignMessage(lang, designScreen)
      const suggestions = alreadyProfessionalSuggestions(lang)
      return {
        type: 'informational_answer',
        language: lang,
        intent,
        summary: assistantMessage,
        assistantMessage,
        suggestions,
        actions: suggestions.map((s) => ({ id: s.id, label: s.label, command: s.command })),
      }
    }
  }

  if (intent === 'unknown' || intent === 'unclear') {
    const fallback = buildAgentResponse({ ...classified, category: 'unsupported' })!
    return {
      type: 'clarification_needed',
      language: lang,
      summary: fallback.content,
      assistantMessage: fallback.content,
      suggestions: fallback.suggestions,
      actions: fallback.suggestions?.map((s) => ({ id: s.id, label: s.label, command: s.command })),
    }
  }

  if (intent === 'blocking_launch') {
    const blockers = getEngineLaunchBlockers(
      buildId,
      studio as StudioState,
      ctx,
      lang,
    )
    return {
      type: 'informational_answer',
      language: lang,
      intent,
      summary: blockers,
      assistantMessage: blockers,
      readOnly: true,
    }
  }

  const target = resolveBuilderTarget(context, intent, params)
  const plan = createBuildPlan(buildId, intent, effectivePrompt, ctx, lang, params)

  if (!plan) {
    const msg =
      lang === 'es'
        ? 'No pude convertir eso en cambios todavía. Probá una de estas acciones:'
        : "I couldn't turn that into changes yet. Try one of these:"
    const suggestions = buildCommandSuggestions(lang)
    return {
      type: 'clarification_needed',
      language: lang,
      intent,
      summary: msg,
      assistantMessage: msg,
      suggestions,
      actions: suggestions.map((s) => ({ id: s.id, label: s.label, command: s.command })),
    }
  }

  const activity = buildActivitySteps(context, intent, lang, target.screen)
  const assistantMessage = contextPrefix + designPrefix + buildProposedAssistantMessage(plan, context)
  const summary = planSummaryFromContext(plan, context)

  if (plan.readOnly) {
    return {
      type: 'informational_answer',
      language: lang,
      intent,
      target,
      summary,
      assistantMessage,
      plan,
      readOnly: true,
      activity,
    }
  }

  return {
    type: 'proposed_change',
    language: lang,
    intent,
    target,
    summary,
    assistantMessage,
    plan,
    activity,
    previewUpdated: plan.fileOperations.length > 0,
  }
}

export function applyBuilderPlan(input: BuilderApplyInput, versionId: string): BuilderApplyResult | null {
  const ctx = enrichedBuildContext(input.build)
  const before = input.beforeAppState

  const result = applyBuildPlan(input.buildId, input.plan, ctx, versionId)
  if (!result.changedFiles.length) return null

  const previewUpdated = !appStateEquals(before, result.appState)
  const designIntent =
    input.plan.intent === 'improve_design' ||
    input.plan.intent === 'improve_screen_design' ||
    input.plan.intent === 'improve_current_page_professionally' ||
    input.plan.intent === 'add_interactive_background'

  if (!previewUpdated && !designIntent) return null

  return {
    applied: true,
    previewUpdated: previewUpdated || designIntent,
    changedFiles: result.changedFiles,
    appState: result.appState,
    changes: result.changes,
    snapshotId: result.snapshotId,
    humanSummary: result.humanSummary,
  }
}

export function verifyPreviewChanged(before: GeneratedApp, after: GeneratedApp, intent: string): boolean {
  if (!appStateEquals(before, after)) return true
  if (intent === 'improve_current_page_professionally') {
    return after.theme.style === 'premium' || after.pages.some((p) => p.layout === 'professional')
  }
  if (intent === 'add_interactive_background') {
    return Boolean(after.theme.interactiveBackground)
  }
  return false
}

export { buildAppliedAssistantMessage, planToProposal, inspectProject }
