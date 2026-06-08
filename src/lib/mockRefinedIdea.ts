import type { Idea, RefinedIdeaOutput } from '../types/idea'

export function mockRefinedIdeaFromHistory(idea: Idea): RefinedIdeaOutput {
  const firstUserMsg = idea.conversationHistory.find((m) => m.role === 'user')?.content ?? idea.rawText
  const lastResponse = [...idea.conversationHistory].reverse().find((m) => m.response)?.response

  const productType = idea.productType || detectProductType(firstUserMsg)
  const targetUser = idea.targetUser || inferTargetUser(firstUserMsg)
  const problem = idea.problem || lastResponse?.critique || 'Users lack a focused tool for this painful moment.'

  return {
    title: idea.title || generateTitle(firstUserMsg),
    oneLineConcept: idea.summary || lastResponse?.refinedIdea || firstUserMsg.slice(0, 120),
    targetUser,
    problem,
    productType,
    mvp: idea.mvpSummary || lastResponse?.refinedIdea || `Smallest version: one core workflow for ${targetUser}.`,
    phase2:
      idea.phaseTwoSummary ||
      'Expand to team features, integrations, and retention loops once first users validate the wedge.',
    risks: idea.risks.length ? idea.risks : lastResponse?.weakAssumptions ?? ['Distribution is harder than building'],
    whyNow: 'AI-native workflows and faster shipping cycles make focused vertical tools viable now.',
    firstUsers: idea.firstUsers || '5–10 people who already complain about this problem in public.',
    monetization: idea.monetization || inferMonetization(productType),
  }
}

function generateTitle(text: string): string {
  const cleaned = text.trim().slice(0, 60)
  if (cleaned.length < 20) return cleaned || 'Untitled idea'
  const words = cleaned.split(/\s+/).slice(0, 6).join(' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

function detectProductType(text: string): string {
  const lower = text.toLowerCase()
  if (lower.includes('saas') || lower.includes('b2b')) return 'B2B SaaS'
  if (lower.includes('marketplace')) return 'Marketplace'
  if (lower.includes('mobile') || lower.includes('app')) return 'Mobile app'
  if (lower.includes('api') || lower.includes('developer')) return 'Developer tool'
  if (lower.includes('ai')) return 'AI-native product'
  return 'Web app'
}

function inferTargetUser(text: string): string {
  const lower = text.toLowerCase()
  if (lower.includes('founder')) return 'Founders shipping weekly'
  if (lower.includes('student')) return 'Students with a recurring goal'
  if (lower.includes('team') || lower.includes('company')) return 'Small teams with a shared workflow pain'
  return 'One specific user with a painful recurring moment'
}

function inferMonetization(productType: string): string {
  if (productType.includes('B2B')) return 'Monthly subscription per seat'
  if (productType.includes('Marketplace')) return 'Take rate on transactions'
  if (productType.includes('Developer')) return 'Usage-based pricing with free tier'
  return 'Freemium with paid upgrade for power users'
}
