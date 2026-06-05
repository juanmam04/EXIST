import type { Build } from '../types/build'
import type { AskExistResponse } from '../types/askExist'
import { mockAskExist } from '../lib/mockAskExist'

/** Replace with POST /api/builds/:id/ask when real AI is wired up. */
export async function askExist(build: Build, question: string): Promise<AskExistResponse> {
  await new Promise((resolve) => setTimeout(resolve, 480))
  return mockAskExist(build, question)
}
