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
}
