import type { StudioMessage } from '../../types/studio'
import { classifyMessage, type ClassifiedMessage } from './messageClassifier'
import { buildAgentResponse, ignoreAckResponse, type ChatAgentResponse } from './chatResponses'
import type { StudioChatOutcome } from '../../types/studio'

/** Categories that should invoke the coding agent (tools + file edits). */
const BUILD_AGENT_CATEGORIES = new Set<ClassifiedMessage['category']>([
  'build_command',
  'small_ui_change',
  'feature_request',
  'infrastructure_request',
  'bug_report',
])

export function classifyStudioInput(raw: string, recentMessages: StudioMessage[] = []): ClassifiedMessage {
  return classifyMessage(raw, recentMessages)
}

export function shouldInvokeBuildAgent(classified: ClassifiedMessage): boolean {
  return BUILD_AGENT_CATEGORIES.has(classified.category)
}

export function isLaunchReadOnlyQuery(classified: ClassifiedMessage): boolean {
  return (
    classified.category === 'launch_question' ||
    classified.intent === 'blocking_launch' ||
    classified.intent === 'prepare_launch'
  )
}

export function resolveConversationalResponse(
  classified: ClassifiedMessage,
  options?: { ignoreCommand?: boolean; language?: 'es' | 'en' },
): ChatAgentResponse | null {
  if (options?.ignoreCommand) {
    const lang = options.language ?? (classified.language === 'es' ? 'es' : 'en')
    return ignoreAckResponse(lang)
  }
  if (shouldInvokeBuildAgent(classified) || isLaunchReadOnlyQuery(classified)) {
    return null
  }
  return buildAgentResponse(classified)
}

export function conversationalOutcomeToEngine(
  response: ChatAgentResponse,
): 'clarification' | 'data_detected' | 'info' | 'unsupported' {
  switch (response.outcome) {
    case 'clarification':
      return 'clarification'
    case 'data_detected':
      return 'data_detected'
    case 'unsupported':
      return 'unsupported'
    default:
      return 'info'
  }
}

export function outcomeToMessageTypeFromChat(outcome: StudioChatOutcome | string): StudioMessage['messageType'] {
  switch (outcome) {
    case 'clarification':
    case 'data_detected':
    case 'info':
    case 'unsupported':
      return 'assistant_clarification'
    default:
      return 'assistant_clarification'
  }
}
