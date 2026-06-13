import type { VercelRequest, VercelResponse } from '@vercel/node'
import { parseThinkApiHistory } from '../src/lib/thinkHistory.js'
import { refineIdeaFromHistory } from '../server/refineIdea.js'
import { handleApiError, methodNotAllowed, readJsonBody } from './_lib.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    methodNotAllowed(res, 'POST')
    return
  }

  const body = readJsonBody<{ history?: unknown; rawText?: string }>(req)
  const history = parseThinkApiHistory(body.history)
  const rawText = typeof body.rawText === 'string' ? body.rawText : ''

  if (!history.length && !rawText.trim()) {
    res.status(400).json({ error: 'Conversation history is required.' })
    return
  }

  try {
    const refined = await refineIdeaFromHistory(history, rawText)
    res.status(200).json(refined)
  } catch (error) {
    handleApiError(res, error, 'Refine idea')
  }
}
