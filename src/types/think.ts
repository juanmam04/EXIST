export type ThinkMode =
  | 'bigIdea'
  | 'improve'
  | 'compare'
  | 'killAssumptions'
  | 'firstUsers'
  | 'toBuild'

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
}
