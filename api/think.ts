import type { VercelRequest, VercelResponse } from '@vercel/node'
import type { ThinkMessage } from '../src/types/think.js'
import { thinkWithAI } from '../server/think.js'
import { handleApiError, methodNotAllowed, readJsonBody } from './_lib.js'

function isThinkMessage(value: unknown): value is ThinkMessage {
  if (!value || typeof value !== 'object') return false
  const m = value as ThinkMessage
  return (
    typeof m.id === 'string' &&
    (m.role === 'user' || m.role === 'exist') &&
    typeof m.content === 'string' &&
    typeof m.createdAt === 'string'
  )
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    methodNotAllowed(res, 'POST')
    return
  }

  const body = readJsonBody<{
    input?: string
    language?: 'es' | 'en'
    history?: ThinkMessage[]
  }>(req)

  const input = typeof body.input === 'string' ? body.input.trim() : ''
  const language = body.language === 'es' ? 'es' : 'en'
  const history = Array.isArray(body.history) ? body.history.filter(isThinkMessage) : []

  if (!input) {
    res.status(400).json({ error: 'Input is required.' })
    return
  }

  if (input.length > 2000) {
    res.status(400).json({ error: 'Message is too long. Keep it under 2000 characters.' })
    return
  }

  try {
    const response = await thinkWithAI(input, history, language)
    res.status(200).json(response)
  } catch (error) {
    handleApiError(res, error, 'Think')
  }
}
