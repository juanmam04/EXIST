export type ThinkMode =
  | 'bigIdea'
  | 'improve'
  | 'compare'
  | 'killAssumptions'
  | 'firstUsers'
  | 'toBuild'

export interface ThinkIdeaDraft {
  targetUser: string
  problem: string
  solution: string
  mvp: string
}

export interface ThinkMessage {
  id: string
  role: 'user' | 'exist'
  content: string
  response?: ThinkResponse
  createdAt: string
}

export interface ThinkResponse {
  critique: string
  betterAngle: string
  weakAssumptions: string[]
  nextQuestion: string
  buildReady: boolean
  refinedIdea: string
  ideaDraft?: ThinkIdeaDraft
  language?: 'es' | 'en'
}

/** One refinement pass — stored for persistence, not shown as chat. */
export interface ThinkRevision {
  id: string
  draft: string
  mode: ThinkMode
  response: ThinkResponse
  createdAt: string
}

export type ThinkReadiness = 'drafting' | 'ready'
