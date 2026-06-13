import type { ThinkResponse } from './think'

export type IdeaStatus =
  | 'exploring'
  | 'saved'
  | 'refined'
  | 'ready_to_build'
  | 'converted'
  | 'archived'

export interface IdeaConversationMessage {
  id: string
  role: 'user' | 'exist'
  content: string
  response?: ThinkResponse
  createdAt: string
}

export interface Idea {
  id: string
  userId: string | null
  title: string
  rawText: string
  summary: string
  problem: string
  targetUser: string
  productType: string
  market: string
  country: string
  language: string
  currency: string
  monetization: string
  risks: string[]
  assumptions: string[]
  firstUsers: string
  possibleNames: string[]
  mvpSummary: string
  phaseTwoSummary: string
  conversationHistory: IdeaConversationMessage[]
  status: IdeaStatus
  convertedBuildId: string | null
  createdAt: string
  updatedAt: string
}

export interface RefinedIdeaOutput {
  title: string
  oneLineConcept: string
  targetUser: string
  problem: string
  productType: string
  mvp: string
  phase2: string
  risks: string[]
  whyNow: string
  firstUsers: string
  monetization: string
}

export type CreateIdeaInput = Partial<Omit<Idea, 'id' | 'createdAt' | 'updatedAt'>> & {
  title: string
  rawText: string
}

export const IDEA_STATUS_LABELS: Record<IdeaStatus, string> = {
  exploring: 'Exploring',
  saved: 'Saved',
  refined: 'Refined',
  ready_to_build: 'Ready to build',
  converted: 'Converted',
  archived: 'Archived',
}
