import type { Build } from '../../types/build'
import type { StudioIntent, StudioMessage, StudioState } from '../../types/studio'
import { resolveConversationThread } from '../../lib/conversationThread'
import { detectInputLanguage } from '../../lib/detectLanguage'
import type { BuildContext } from '../buildStudio/types'
import {
  classifyStudioInput,
  conversationalOutcomeToEngine,
  instantChatResponse,
  isInstantChatMessage,
  isLaunchReadOnlyQuery,
  isStudioChatQuestion,
  looksLikeBuildRequest,
  resolveConversationalResponse,
  shouldInvokeBuildAgent,
} from './studioMessageRouter'
import {
  isRestorePreviousVersionIntent,
  normalizeStudioIntent,
  type IntentResolveContext,
  type NormalizedIntent,
} from './intentNormalizer'
import { isLocalSupportedIntent } from './localIntents'
import type { ChatAgentResponse } from './chatResponses'

export interface StudioMessageContext {
  build: Build
  studio: StudioState
  ctx: BuildContext
  recentMessages?: StudioMessage[]
}

export type StudioRouteAction =
  | { kind: 'instant_chat'; response: ChatAgentResponse }
  | { kind: 'studio_chat_question'; command: string; language: 'es' | 'en' }
  | { kind: 'informational'; content: string; outcome: 'info' | 'clarification' | 'data_detected' | 'unsupported'; suggestions?: ChatAgentResponse['suggestions'] }
  | { kind: 'restore_version' }
  | { kind: 'local_build'; command: string; intent: StudioIntent; normalized: NormalizedIntent; ack?: string }
  | { kind: 'ai_build'; command: string }
  | { kind: 'skip'; reason: 'not_build' }

function collectIntentContext(studio: StudioState): IntentResolveContext {
  return {
    preview: studio.previewContext,
    memory: studio.conversationMemory,
  }
}

/**
 * Unified Build Studio message router.
 * Pipeline: context → language → preview error → classify → follow-up → local intent → AI fallback.
 */
export function handleStudioMessage(message: string, input: StudioMessageContext): StudioRouteAction {
  const trimmed = message.trim()
  const { studio, ctx } = input
  const recentMessages = input.recentMessages ?? studio.messages
  const lang = ctx.language?.toLowerCase().startsWith('span') ? 'es' : 'en'

  if (!trimmed) {
    return { kind: 'skip', reason: 'not_build' }
  }

  if (isInstantChatMessage(trimmed)) {
    return { kind: 'instant_chat', response: instantChatResponse(trimmed, lang) }
  }

  if (isStudioChatQuestion(trimmed) && !looksLikeBuildRequest(trimmed)) {
    return { kind: 'studio_chat_question', command: trimmed, language: lang }
  }

  const thread = resolveConversationThread(trimmed, recentMessages)
  if (thread.kind === 'summarize_last' || thread.kind === 'challenge_last_apply') {
    return { kind: 'informational', content: '__thread__', outcome: 'info' }
  }

  const intentContext = collectIntentContext(studio)
  const normalized = normalizeStudioIntent(trimmed, intentContext)

  if (isRestorePreviousVersionIntent(normalized)) {
    return { kind: 'restore_version' }
  }

  if (normalized.intent === 'summarize_changes') {
    return { kind: 'informational', content: '__summarize__', outcome: 'info' }
  }

  const classified = classifyStudioInput(trimmed, recentMessages)
  const isIgnore = /\b(ignorar|ignore)\b/i.test(trimmed)

  if (isLaunchReadOnlyQuery(classified) || normalized.intent === 'blocking_launch') {
    return { kind: 'informational', content: '__launch_blockers__', outcome: 'info' }
  }

  if (thread.kind === 'refine_last_command' && thread.command) {
    const refinedNormalized = normalizeStudioIntent(thread.command, intentContext)
    if (isLocalSupportedIntent(refinedNormalized.intent) || refinedNormalized.intent !== 'unknown') {
      return {
        kind: 'local_build',
        command: thread.command,
        intent: refinedNormalized.intent,
        normalized: refinedNormalized,
        ack: thread.ack,
      }
    }
  }

  const conversational = resolveConversationalResponse(classified, {
    ignoreCommand: isIgnore,
    language: lang,
  })
  if (conversational && !shouldInvokeBuildAgent(classified)) {
    return {
      kind: 'informational',
      content: conversational.content,
      outcome: conversationalOutcomeToEngine(conversational),
      suggestions: conversational.suggestions,
    }
  }

  if (isLocalSupportedIntent(normalized.intent)) {
    return {
      kind: 'local_build',
      command: trimmed,
      intent: normalized.intent,
      normalized,
    }
  }

  if (looksLikeBuildRequest(trimmed)) {
    return { kind: 'ai_build', command: trimmed }
  }

  if (conversational) {
    return {
      kind: 'informational',
      content: conversational.content,
      outcome: conversationalOutcomeToEngine(conversational),
      suggestions: conversational.suggestions,
    }
  }

  if (!looksLikeBuildRequest(trimmed)) {
    return { kind: 'instant_chat', response: instantChatResponse(trimmed, lang) }
  }

  return { kind: 'ai_build', command: trimmed }
}

export function shouldSkipAiAgent(route: StudioRouteAction): boolean {
  return route.kind === 'local_build' || route.kind === 'restore_version' || route.kind === 'informational'
}

export function studioRouteLanguage(message: string): 'es' | 'en' {
  return detectInputLanguage(message) === 'es' ? 'es' : 'en'
}
