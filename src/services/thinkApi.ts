import type { ThinkMode, ThinkResponse } from '../types/think'
import { mockThinkResponse } from '../lib/mockThinkSpace'

export async function askThinkExist(input: string, mode: ThinkMode = 'improve'): Promise<ThinkResponse> {
  await new Promise((r) => setTimeout(r, 700 + Math.random() * 500))
  return mockThinkResponse(input, mode)
}

// Replace with POST /api/think when backend is ready
