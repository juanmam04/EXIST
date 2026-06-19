import type { Build } from '../../types/build'
import type { StudioMessage, StudioState } from '../../types/studio'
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
} from './intentNormalizer'
import type { ChatAgentResponse } from './chatResponses'

export interface StudioMessageContext {
  build: Build
  studio: StudioState
  ctx: BuildContext
  recentMessages?: StudioMessage[]
  hasProjectFiles?: boolean
}

export type StudioRouteAction =
  | { kind: 'instant_chat'; response: ChatAgentResponse }
  | { kind: 'studio_chat_question'; command: string; language: 'es' | 'en' }
  | { kind: 'informational'; content: string; outcome: 'info' | 'clarification' | 'data_detected' | 'unsupported'; suggestions?: ChatAgentResponse['suggestions'] }
  | { kind: 'restore_version' }
  | { kind: 'ai_build'; command: string }
  | { kind: 'skip'; reason: 'not_build' }

function collectIntentContext(input: StudioMessageContext): IntentResolveContext {
  return {
    preview: input.studio.previewContext,
    memory: input.studio.conversationMemory,
    hasProjectFiles: input.hasProjectFiles,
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

  const intentContext = collectIntentContext(input)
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
    return { kind: 'ai_build', command: thread.command }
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

  if (looksLikeBuildRequest(trimmed) || normalized.intent !== 'unknown') {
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
  return route.kind === 'restore_version' || route.kind === 'informational'
}

export function studioRouteLanguage(message: string): 'es' | 'en' {
  return detectInputLanguage(message) === 'es' ? 'es' : 'en'
}
