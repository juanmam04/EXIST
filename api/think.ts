import type { VercelRequest, VercelResponse } from '@vercel/node'
import { thinkWithAI, type ThinkHistoryMessage, type ThinkMode } from '../server/think.js'
import { handleApiError, methodNotAllowed, readJsonBody } from './_lib.js'

const MODES = new Set([
  'bigIdea',
  'improve',
  'compare',
  'killAssumptions',
  'firstUsers',
  'toBuild',
])

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    methodNotAllowed(res, 'POST')
    return
  }

  const body = readJsonBody<{
    message?: string
    mode?: string
    history?: ThinkHistoryMessage[]
    refinedIdea?: string
  }>(req)

  const message = typeof body.message === 'string' ? body.message.trim() : ''
  const mode = (typeof body.mode === 'string' && MODES.has(body.mode) ? body.mode : 'improve') as ThinkMode

  if (!message) {
    res.status(400).json({ error: 'Message is required.' })
    return
  }

  if (message.length > 4000) {
    res.status(400).json({ error: 'Message is too long.' })
    return
  }

  try {
    const response = await thinkWithAI({
      message,
      mode,
      history: Array.isArray(body.history) ? body.history : undefined,
      refinedIdea: typeof body.refinedIdea === 'string' ? body.refinedIdea : undefined,
    })
    res.status(200).json(response)
  } catch (error) {
    handleApiError(res, error, 'Think')
  }
}
