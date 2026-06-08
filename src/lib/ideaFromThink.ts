import type { ThinkMessage } from '../types/think'
import type { CreateIdeaInput } from '../types/idea'

function detectProductType(text: string): string {
  const lower = text.toLowerCase()
  if (lower.includes('saas') || lower.includes('b2b')) return 'B2B SaaS'
  if (lower.includes('marketplace')) return 'Marketplace'
  if (lower.includes('mobile') || lower.includes('app')) return 'Mobile app'
  if (lower.includes('api') || lower.includes('developer')) return 'Developer tool'
  if (lower.includes('ai')) return 'AI-native product'
  return 'Web app'
}

function generateTitle(firstUserMessage: string): string {
  const cleaned = firstUserMessage.trim()
  if (!cleaned) return 'Untitled idea'
  const words = cleaned.split(/\s+/).slice(0, 6).join(' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

export function buildIdeaFromThinkConversation(
  messages: ThinkMessage[],
  userId: string | null,
): CreateIdeaInput {
  const userMessages = messages.filter((m) => m.role === 'user')
  const firstUser = userMessages[0]?.content ?? ''
  const lastExist = [...messages].reverse().find((m) => m.response)
  const response = lastExist?.response
  const rawText = userMessages.map((m) => m.content).join('\n\n')

  return {
    userId,
    title: generateTitle(firstUser),
    rawText,
    summary: response?.refinedIdea ?? firstUser,
    problem: response?.critique ?? '',
    targetUser: '',
    productType: detectProductType(firstUser),
    market: '',
    country: '',
    language: '',
    currency: '',
    monetization: '',
    risks: response?.critique ? [response.critique] : [],
    assumptions: response?.weakAssumptions ?? [],
    firstUsers: '',
    possibleNames: [],
    mvpSummary: response?.refinedIdea ?? '',
    phaseTwoSummary: '',
    conversationHistory: messages.map((m) => ({
      id: m.id,
      role: m.role,
      content: m.content,
      response: m.response,
      createdAt: m.createdAt,
    })),
    status: 'saved',
    convertedBuildId: null,
  }
}

export function ideaToBuildPrompt(idea: {
  title: string
  summary: string
  rawText: string
  problem: string
  targetUser: string
  productType: string
  market: string
  country: string
  mvpSummary: string
  phaseTwoSummary: string
  risks: string[]
  assumptions: string[]
  monetization: string
  firstUsers: string
}): string {
  const parts = [
    idea.summary || idea.rawText,
    idea.targetUser && `Target user: ${idea.targetUser}`,
    idea.productType && `Product type: ${idea.productType}`,
    (idea.market || idea.country) && `Market: ${[idea.market, idea.country].filter(Boolean).join(', ')}`,
    idea.problem && `Problem: ${idea.problem}`,
    idea.mvpSummary && `MVP: ${idea.mvpSummary}`,
    idea.phaseTwoSummary && `Phase 2: ${idea.phaseTwoSummary}`,
    idea.monetization && `Monetization: ${idea.monetization}`,
    idea.firstUsers && `First users: ${idea.firstUsers}`,
    idea.risks.length && `Risks: ${idea.risks.join('; ')}`,
    idea.assumptions.length && `Assumptions to validate: ${idea.assumptions.join('; ')}`,
  ].filter(Boolean)

  return parts.join('\n\n')
}
