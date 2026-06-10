import type { VercelRequest, VercelResponse } from '@vercel/node'
import { generateWithAI } from '../server/generate.js'
import { handleApiError, methodNotAllowed, readJsonBody } from './_lib.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    methodNotAllowed(res, 'POST')
    return
  }

  const body = readJsonBody<{ idea?: string; context?: Record<string, unknown> }>(req)
  const idea = typeof body.idea === 'string' ? body.idea.trim() : ''

  if (!idea) {
    res.status(400).json({ error: 'Idea is required.' })
    return
  }

  if (idea.length > 2000) {
    res.status(400).json({ error: 'Idea is too long. Keep it under 2000 characters.' })
    return
  }

  try {
    const system = await generateWithAI(idea, body.context)
    res.status(200).json(system)
  } catch (error) {
    handleApiError(res, error, 'Generation')
  }
}
