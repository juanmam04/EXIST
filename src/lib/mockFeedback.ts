import type { FeedbackItem } from '../types/build'

export function transformFeedback(raw: string): Omit<FeedbackItem, 'id' | 'raw' | 'createdAt'> {
  const lower = raw.toLowerCase()

  if (lower.includes('confus') || lower.includes("don't understand")) {
    return {
      insight: 'Onboarding clarity is the friction point.',
      recommendedTask: 'Simplify step 1 copy and add one example goal.',
      copyChange: 'Replace jargon with a single concrete example.',
      priority: 'high',
    }
  }

  if (lower.includes('slow') || lower.includes('performance')) {
    return {
      insight: 'Perceived speed matters more than feature breadth right now.',
      recommendedTask: 'Profile load time and defer non-critical requests.',
      copyChange: 'Add loading skeleton on dashboard entry.',
      priority: 'medium',
    }
  }

  return {
    insight: 'User wants the core loop to feel obvious faster.',
    recommendedTask: 'Tighten the path from signup to first value moment.',
    copyChange: 'Lead with outcome, not features.',
    priority: 'medium',
  }
}
