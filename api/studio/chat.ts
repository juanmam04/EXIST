import type { VercelRequest, VercelResponse } from '@vercel/node'
import { runStudioChat } from '../../server/studioChatApi.js'
import { readStudioAgentImages } from '../../server/studioAgentImages.js'
import { handleApiError, methodNotAllowed, readJsonBody } from '../_lib.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    methodNotAllowed(res, 'POST')
    return
  }

  const body = readJsonBody<{
    command?: string
    language?: 'es' | 'en'
    buildName?: string
    originalIdea?: string
    productType?: string
    market?: string
    images?: unknown
  }>(req)

  const command = typeof body.command === 'string' ? body.command.trim() : ''
  const language = body.language === 'es' ? 'es' : 'en'

  if (!command) {
    res.status(400).json({ error: 'command is required.' })
    return
  }

  if (command.length > 2000) {
    res.status(400).json({ error: 'Command is too long.' })
    return
  }

  try {
    const result = await runStudioChat({
      command,
      language,
      buildName: typeof body.buildName === 'string' ? body.buildName : 'Build',
      originalIdea: typeof body.originalIdea === 'string' ? body.originalIdea : '',
      productType: typeof body.productType === 'string' ? body.productType : undefined,
      market: typeof body.market === 'string' ? body.market : undefined,
      images: readStudioAgentImages(body.images),
    })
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
  maxDuration: 30,
}
