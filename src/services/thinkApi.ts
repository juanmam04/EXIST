import type { ThinkMode, ThinkResponse } from '../types/think'
import { detectInputLanguage } from '../lib/detectLanguage'
import { mockThinkResponse } from '../lib/mockThinkSpace'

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

export async function askThinkExist(
  input: string,
  mode: ThinkMode = 'improve',
  signal?: AbortSignal,
): Promise<ThinkResponse> {
  const language = detectInputLanguage(input)
  await delay(700 + Math.random() * 500, signal)
  // Real API: POST /api/think with { input, mode, language }
  return mockThinkResponse(input, mode, language)
}

// Replace mock with POST /api/think when backend is ready
