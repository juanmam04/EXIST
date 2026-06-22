import type { VercelRequest, VercelResponse } from '@vercel/node'
import { type StudioAgentFile } from '../../../server/studioAgent.js'
import { readStudioAgentImages } from '../../../server/studioAgentImages.js'
import { runStudioAgentJobRoute } from '../../../server/studioAgentJobRoute.js'
import { handleApiError, methodNotAllowed, readJsonBody } from '../../_lib.js'
import { readUserId } from '../../_userId.js'

function readFiles(value: unknown): StudioAgentFile[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((f): f is { path: string; content: string } => {
      return (
        f &&
        typeof f === 'object' &&
        typeof (f as { path?: string }).path === 'string' &&
        typeof (f as { content?: string }).content === 'string'
      )
    })
    .map((f) => ({ path: f.path.trim(), content: f.content }))
}

function readRecentMessages(value: unknown): { role: 'user' | 'assistant'; content: string }[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((m): m is { role: 'user' | 'assistant'; content: string } => {
      return (
        m &&
        typeof m === 'object' &&
        ((m as { role?: string }).role === 'user' || (m as { role?: string }).role === 'assistant') &&
        typeof (m as { content?: string }).content === 'string'
      )
    })
    .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }))
}

function readPreviewError(value: unknown) {
  if (!value || typeof value !== 'object') return undefined
  const message = typeof (value as { message?: string }).message === 'string' ? (value as { message: string }).message.trim() : ''
  if (!message) return undefined
  return {
    message: message.slice(0, 2000),
    source:
      typeof (value as { source?: string }).source === 'string' ?
        (value as { source: string }).source.slice(0, 500)
      : undefined,
    file:
      typeof (value as { file?: string }).file === 'string' ?
        (value as { file: string }).file.slice(0, 500)
      : undefined,
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    methodNotAllowed(res, 'POST')
    return
  }

  const body = readJsonBody<{
    buildId?: string
    command?: string
    language?: 'es' | 'en'
    buildName?: string
    originalIdea?: string
    productType?: string
    market?: string
    files?: unknown
    recentMessages?: unknown
    previewError?: unknown
    images?: unknown
    resume?: unknown
  }>(req)

  try {
    const result = await runStudioAgentJobRoute(
      {
        buildId: body.buildId,
        command: body.command,
        language: body.language,
        buildName: body.buildName,
        originalIdea: body.originalIdea,
        productType: body.productType,
        market: body.market,
        files: readFiles(body.files),
        recentMessages: readRecentMessages(body.recentMessages),
        previewError: readPreviewError(body.previewError),
        images: readStudioAgentImages(body.images),
        resume: body.resume,
      },
      readUserId(req),
    )

    if (result.kind === 'casual') {
      res.status(200).json(result.payload)
      return
    }
    if (result.kind === 'error') {
      res.status(result.status).json({ error: result.message })
      return
    }
    res.status(result.status).json(result.payload)
  } catch (error) {
    handleApiError(res, error, 'Studio agent job')
  }
}

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '8mb',
    },
  },
  maxDuration: 60,
  memory: 1024,
}
