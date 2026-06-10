<<<<<<< HEAD
import type { ThinkMode, ThinkResponse } from './think'

export type IdeaStatus = 'thinking' | 'ready' | 'converted'

export interface IdeaMessage {
  id: string
  role: 'user' | 'exist'
  content: string
  mode?: ThinkMode
=======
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
>>>>>>> 0b8b88049ffc5b797f98f54917119975fba3bf83
  response?: ThinkResponse
  createdAt: string
}

export interface Idea {
  id: string
<<<<<<< HEAD
  userId: string
  title: string
  rawIdea: string
  refinedIdea: string
  status: IdeaStatus
  messages: IdeaMessage[]
  buildId?: string
  createdAt: string
  updatedAt: string
}
=======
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
>>>>>>> 0b8b88049ffc5b797f98f54917119975fba3bf83
