import type { VercelRequest, VercelResponse } from '@vercel/node'
import { transcribeWithWhisper } from '../server/transcribe.js'
import { handleApiError, methodNotAllowed, readJsonBody } from './_lib.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    methodNotAllowed(res, 'POST')
    return
  }

  const body = readJsonBody<{
    audio?: string
    mimeType?: string
    language?: 'es' | 'en'
  }>(req)

  const audio = typeof body.audio === 'string' ? body.audio.trim() : ''
  const mimeType = typeof body.mimeType === 'string' ? body.mimeType : 'audio/webm'
  const language =
    typeof body.language === 'string' && body.language !== 'auto' ? body.language : undefined

  if (!audio) {
    res.status(400).json({ error: 'Audio is required.' })
    return
  }

  try {
    const buffer = Buffer.from(audio, 'base64')
    if (buffer.length > 12 * 1024 * 1024) {
      res.status(400).json({ error: 'Audio too large. Max 12MB.' })
      return
    }
    const text = await transcribeWithWhisper(buffer, mimeType, language)
    res.status(200).json({ text })
  } catch (error) {
    handleApiError(res, error, 'Transcribe')
  }
}
