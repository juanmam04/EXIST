import type { ThinkMode, ThinkResponse } from './think'

export type IdeaStatus = 'thinking' | 'ready' | 'converted'

export interface IdeaMessage {
  id: string
  role: 'user' | 'exist'
  content: string
  mode?: ThinkMode
  response?: ThinkResponse
  createdAt: string
}

export interface Idea {
  id: string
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
