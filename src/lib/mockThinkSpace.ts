import type { ThinkMessage, ThinkMode, ThinkResponse } from '../types/think'
import { detectInputLanguage, type InputLanguage } from './detectLanguage'
import { buildThinkResponseFromConversation } from './synthesizeThinkIdea'

const MODE_PROMPTS: Record<ThinkMode, string> = {
  bigIdea: 'I need a big idea',
  improve: 'Improve this idea',
  compare: 'Compare ideas',
  killAssumptions: 'Kill weak assumptions',
  firstUsers: 'Find first users',
  toBuild: 'Turn this into a Build',
}

export function getThinkModePrompt(mode: ThinkMode): string {
  return MODE_PROMPTS[mode]
}

export const THINK_MODES: { id: ThinkMode; label: string }[] = [
  { id: 'bigIdea', label: 'I need a big idea' },
  { id: 'improve', label: 'Improve this idea' },
  { id: 'compare', label: 'Compare ideas' },
  { id: 'killAssumptions', label: 'Kill weak assumptions' },
  { id: 'firstUsers', label: 'Find first users' },
  { id: 'toBuild', label: 'Turn this into a Build' },
]

export function mockThinkResponse(
  input: string,
  _mode: ThinkMode,
  lang: InputLanguage = detectInputLanguage(input),
  history: ThinkMessage[] = [],
): ThinkResponse {
  const result = buildThinkResponseFromConversation(input, history, lang)

  return {
    critique: result.critique,
    betterAngle: result.betterAngle,
    weakAssumptions: result.weakAssumptions,
    nextQuestion: result.nextQuestion,
    buildReady: result.buildReady,
    refinedIdea: result.refinedIdea,
    ideaDraft: result.ideaDraft,
    language: lang,
  }
}
