<<<<<<< HEAD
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
=======
import type { ThinkIdeaDraft, ThinkMessage, ThinkMode, ThinkResponse } from '../types/think'
import { getBrowserLocale, resolveChatLanguage } from '../lib/resolveChatLanguage'
import { mockThinkResponse } from '../lib/mockThinkSpace'
import { toThinkApiHistory } from '../lib/thinkHistory'
import { apiBadResponseMessage, apiNetworkErrorMessage, apiUrl } from '../lib/api'

function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason ?? new DOMException('Aborted', 'AbortError'))
      return
    }
    const id = setTimeout(resolve, ms)
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(id)
        reject(signal.reason ?? new DOMException('Aborted', 'AbortError'))
      },
      { once: true },
    )
  })
}

async function askThinkExistRemote(
  input: string,
  history: ThinkMessage[],
  language: 'es' | 'en',
  locale: string,
  ideaDraft?: ThinkIdeaDraft,
  signal?: AbortSignal,
): Promise<ThinkResponse> {
  const res = await fetch(apiUrl('/api/think'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      input,
      language,
      locale,
      history: toThinkApiHistory(history),
      ideaDraft,
    }),
    signal,
  })

  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as { error?: string } | null
    throw new Error(data?.error ?? apiBadResponseMessage())
  }

  return (await res.json()) as ThinkResponse
}

export async function askThinkExist(
  input: string,
  _mode: ThinkMode = 'improve',
  signal?: AbortSignal,
  history: ThinkMessage[] = [],
  ideaDraft?: ThinkIdeaDraft,
): Promise<ThinkResponse> {
  const language = resolveChatLanguage(input, history)
  const locale = getBrowserLocale()

  try {
    return await askThinkExistRemote(input, history, language, locale, ideaDraft, signal)
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err
    if (err instanceof TypeError) {
      await delay(400 + Math.random() * 400, signal)
      return mockThinkResponse(input, 'improve', language, history)
    }
    if (import.meta.env.DEV) {
      await delay(400 + Math.random() * 400, signal)
      return mockThinkResponse(input, 'improve', language, history)
    }
    throw new Error(err instanceof Error ? err.message : apiNetworkErrorMessage())
  }
>>>>>>> 0b8b88049ffc5b797f98f54917119975fba3bf83
}
