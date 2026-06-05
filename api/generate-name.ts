import type { VercelRequest, VercelResponse } from '@vercel/node'
import { generateNameOptions } from '../server/generateName.js'
import { handleApiError, methodNotAllowed, readJsonBody } from './_lib.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    methodNotAllowed(res, 'POST')
    return
  }

  const body = readJsonBody<{
    idea?: string
    context?: string
    excludeNames?: unknown
  }>(req)

  const idea = typeof body.idea === 'string' ? body.idea.trim() : ''
  const context = typeof body.context === 'string' ? body.context.trim() : undefined
  const excludeRaw = body.excludeNames
  const excludeNames = Array.isArray(excludeRaw)
    ? excludeRaw.filter((n): n is string => typeof n === 'string')
    : []

  if (!idea) {
    res.status(400).json({ error: 'Idea is required.' })
    return
  }

  if (idea.length > 2000) {
    res.status(400).json({ error: 'Idea is too long. Keep it under 2000 characters.' })
    return
  }

  try {
    const names = await generateNameOptions(idea, { context, excludeNames })
    res.status(200).json({ names })
  } catch (error) {
    handleApiError(res, error, 'Name generation')
  }
}
