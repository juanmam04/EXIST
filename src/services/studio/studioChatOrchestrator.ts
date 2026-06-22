import type { StudioMessage } from '../../types/studio'
import type { ClassifiedMessage } from '../buildStudio/messageClassifier'
import {
  isLaunchReadOnlyQuery,
  looksLikeBuildRequest,
  shouldInvokeBuildAgent,
} from '../buildStudio/studioMessageRouter'
import { isUnstyledDesignComplaint, shouldFixStylesNow } from '../../lib/studioChatImages'

/** When true, run the code agent / local repair — never skip straight to canned templates. */
export function shouldRunStudioCodePipeline(
  command: string,
  classified: ClassifiedMessage,
  messages: StudioMessage[],
  previewRoute: string,
  hasImages: boolean,
): boolean {
  if (shouldFixStylesNow(command, messages, previewRoute)) return true
  if (isUnstyledDesignComplaint(command)) return true
  if (hasImages) return true
  if (shouldInvokeBuildAgent(classified)) return true
  if (looksLikeBuildRequest(command)) return true
  if (isLaunchReadOnlyQuery(classified)) return true
  return false
}

export function studioThinkingLabel(lang: 'es' | 'en'): string {
  return lang === 'es' ? 'Pensando…' : 'Thinking…'
}
