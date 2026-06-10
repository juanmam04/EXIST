import type { ThinkMode, ThinkResponse } from '../types/think'
import { apiBadResponseMessage, apiNetworkErrorMessage, apiUrl } from '../lib/api'

export class ThinkError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ThinkError'
  }
}

export interface ThinkHistoryMessage {
  role: 'user' | 'assistant'
  content: string
}

export async function askThinkExist(
  message: string,
  mode: ThinkMode = 'improve',
  options?: {
    history?: ThinkHistoryMessage[]
    refinedIdea?: string
  },
): Promise<ThinkResponse> {
  let response: Response

  try {
    response = await fetch(apiUrl('/api/think'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        mode,
        history: options?.history,
        refinedIdea: options?.refinedIdea,
      }),
    })
  } catch {
    throw new ThinkError(apiNetworkErrorMessage())
  }

  let data: { error?: string }
  try {
    data = await response.json()
  } catch {
    throw new ThinkError(response.ok ? 'Invalid response from server.' : apiBadResponseMessage())
  }

  if (!response.ok) {
    throw new ThinkError(data.error ?? 'Failed to get Think response.')
  }

  return data as ThinkResponse
}
