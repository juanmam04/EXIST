import type { ThinkIdeaDraft, ThinkMessage, ThinkMode, ThinkResponse } from '../types/think'
import { getBrowserLocale, resolveChatLanguage } from '../lib/resolveChatLanguage'
import { toThinkApiHistory } from '../lib/thinkHistory'
import { apiBadResponseMessage, apiNetworkErrorMessage, apiUrl } from '../lib/api'

export class ThinkError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ThinkError'
  }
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

  let res: Response
  try {
    res = await fetch(apiUrl('/api/think'), {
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
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err
    throw new ThinkError(apiNetworkErrorMessage())
  }

  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as { error?: string } | null
    throw new ThinkError(data?.error ?? apiBadResponseMessage())
  }

  return (await res.json()) as ThinkResponse
}
