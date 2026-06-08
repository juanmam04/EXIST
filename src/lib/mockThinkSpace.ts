import type { ThinkMode, ThinkResponse } from '../types/think'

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

function critiqueFor(input: string): string {
  const lower = input.toLowerCase()
  if (lower.includes('habit')) {
    return 'This is too generic. Habit apps fail because motivation drops. Pick one painful identity-based use case: founders shipping daily, students preparing exams, or gym beginners tracking visible progress.'
  }
  if (lower.includes('ai') || lower.includes('chatbot')) {
    return 'Another AI wrapper is not a moat. What workflow do you own end-to-end that a general chatbot cannot replace?'
  }
  if (lower.includes('marketplace') || lower.includes('platform')) {
    return 'Marketplaces die on cold start. Which side will you force first — supply or demand — and how will you get 10 of them manually?'
  }
  return 'The idea is still broad. Narrow to one user, one painful moment, and one outcome they would pay for or use daily.'
}

export function mockThinkResponse(input: string, mode: ThinkMode): ThinkResponse {
  const critique = critiqueFor(input)
  const angle =
    mode === 'firstUsers'
      ? 'Start with 5 people who already complain about this problem in public. DM them with a specific question, not a pitch.'
      : mode === 'compare'
        ? 'Compare on: speed to first value, distribution advantage, and what you can ship in 7 days — not feature count.'
        : 'Pick the wedge where you can ship something useful in one week and learn from real usage.'

  const assumptions = [
    'Users will change behavior without a strong trigger',
    'The problem is painful enough to solve repeatedly',
    'You can reach first users without paid ads',
  ]

  const nextQuestion =
    mode === 'toBuild'
      ? 'What is the smallest version a real user could try this week?'
      : 'Which user do you want to own — and what do they do in the first 60 seconds?'

  const buildReady = mode === 'toBuild' || input.length > 20

  return {
    critique,
    betterAngle: angle,
    weakAssumptions: assumptions,
    nextQuestion,
    buildReady,
    refinedIdea: `${input.trim()} — focused on one user, one painful moment, one weekly outcome.`,
  }
}
