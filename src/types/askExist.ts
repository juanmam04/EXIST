export interface AskExistResponse {
  recommendation: string
  why: string
  nextAction: string
  contextNote: string
}

export interface AskExistMessage {
  id: string
  question: string
  response: AskExistResponse
  createdAt: string
}
