import type { VercelRequest, VercelResponse } from '@vercel/node'
import { runStudioChat } from '../../server/studioChatApi.js'
import { readStudioChatBody } from '../../server/studioChatBody.js'
import { handleApiError, methodNotAllowed, readJsonBody } from '../_lib.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    methodNotAllowed(res, 'POST')
    return
  }

  const body = readJsonBody<Record<string, unknown>>(req)
  const input = readStudioChatBody(body)

  if (!input) {
    res.status(400).json({ error: 'command is required.' })
    return
  }

  if (input.command.length > 4000) {
    res.status(400).json({ error: 'Command is too long.' })
    return
  }

  try {
    const result = await runStudioChat(input)
    res.status(200).json(result)
  } catch (error) {
    handleApiError(res, error, 'Studio chat')
  }
}

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '8mb',
    },
  },
  maxDuration: 60,
}
