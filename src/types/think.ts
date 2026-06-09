export type ThinkMode =
  | 'bigIdea'
  | 'improve'
  | 'compare'
  | 'killAssumptions'
  | 'firstUsers'
  | 'toBuild'

/** Idea acumulada turno a turno — cada campo se va llenando con la charla */
export interface ThinkIdeaDraft {
  targetUser: string
  problem: string
  insight: string
  alternatives: string
  solution: string
  wedge: string
  mvp: string
  firstUsers: string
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
