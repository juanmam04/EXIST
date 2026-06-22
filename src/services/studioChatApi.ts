import { apiNetworkErrorMessage, apiUrl } from '../lib/api'
import i18n from '../i18n/index'
import type { StudioImageMediaType, StudioMessage } from '../types/studio'

export interface StudioChatRequest {
  command: string
  language: 'es' | 'en'
  buildName: string
  originalIdea: string
  productType?: string
  market?: string
  images?: { mediaType: StudioImageMediaType; data: string; name?: string }[]
  history?: { role: 'user' | 'assistant'; content: string }[]
  previewRoute?: string
  activeVersion?: number
  applyNote?: string
}

const CHAT_TIMEOUT_MS = 45_000

export function studioMessagesToChatHistory(messages: StudioMessage[]): { role: 'user' | 'assistant'; content: string }[] {
  return messages
    .filter((m) => m.role === 'user' || m.role === 'exist')
    .slice(-24)
    .map((m) => ({
      role: m.role === 'user' ? ('user' as const) : ('assistant' as const),
      content: m.content.trim(),
    }))
    .filter((m) => m.content.length > 0)
}

export async function runStudioChatApi(body: StudioChatRequest): Promise<{ message: string }> {
  let res: Response
  try {
    res = await fetch(apiUrl('/api/studio/chat'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      credentials: 'same-origin',
      cache: 'no-store',
      signal: AbortSignal.timeout(CHAT_TIMEOUT_MS),
    })
  } catch (e) {
    if (e instanceof DOMException && e.name === 'TimeoutError') {
      throw new Error(i18n.t('errors.agentTimeout'))
    }
    throw new Error(apiNetworkErrorMessage())
  }

  const data = (await res.json().catch(() => null)) as { message?: string; error?: string } | null
  if (!res.ok) {
    throw new Error(data?.error || apiNetworkErrorMessage())
  }
  if (!data?.message) {
    throw new Error(i18n.t('errors.badResponse'))
  }
  return { message: data.message }
}
