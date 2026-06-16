export { classifyMessage, stripMarkdown } from '../buildStudio/messageClassifier'
export type { ClassifiedMessage, MessageCategory } from '../buildStudio/messageClassifier'
export { normalizeStudioIntent } from '../buildStudio/intentNormalizer'
export type { NormalizedIntent } from '../buildStudio/intentNormalizer'

import { classifyMessage } from '../buildStudio/messageClassifier'
import { normalizeStudioIntent } from '../buildStudio/intentNormalizer'
import type { ClassifiedMessage } from '../buildStudio/messageClassifier'
import type { NormalizedIntent } from '../buildStudio/intentNormalizer'
import type { EngineIntent } from './types'

export function classifyPrompt(
  raw: string,
  recentMessages: Parameters<typeof classifyMessage>[1] = [],
): ClassifiedMessage {
  return classifyMessage(raw, recentMessages)
}

export function normalizeIntent(command: string): NormalizedIntent {
  return normalizeStudioIntent(command)
}

export function toEngineIntent(classified: ClassifiedMessage, normalized: NormalizedIntent): EngineIntent {
  if (classified.category === 'email_or_contact') return 'email_or_contact'
  if (classified.category === 'url') return 'url'
  if (classified.category === 'unclear_request' || classified.category === 'plain_text_note') return 'unclear'
  if (normalized.intent !== 'unknown') return normalized.intent
  return 'unknown'
}
