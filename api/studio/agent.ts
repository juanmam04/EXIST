import type { VercelRequest, VercelResponse } from '@vercel/node'
import { listCloudBuildFiles } from '../../server/buildFilesRepository.js'
import { isDbConfigured } from '../../server/db.js'
import { casualStudioReply, isCasualStudioCommand } from '../../server/studioChatGuard.js'
import { runStudioAgent, type StudioAgentFile } from '../../server/studioAgent.js'
import { handleApiError, methodNotAllowed, readJsonBody } from '../_lib.js'
import { readUserId } from '../_userId.js'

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

async function resolveAgentFiles(
  req: VercelRequest,
  buildId: string,
  inlineFiles: StudioAgentFile[],
): Promise<StudioAgentFile[]> {
  const userId = readUserId(req)
  if (buildId && userId && isDbConfigured()) {
    try {
      const cloud = await listCloudBuildFiles(buildId, userId)
      if (cloud.length > 0) {
        return cloud.map((f) => ({ path: f.path, content: f.content }))
      }
    } catch (error) {
      console.warn('[EXIST] Studio agent: cloud file load failed, using inline files:', error)
    }
  }
  return inlineFiles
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
  }>(req)

  const command = typeof body.command === 'string' ? body.command.trim() : ''
  const language = body.language === 'es' ? 'es' : 'en'
  const buildId = typeof body.buildId === 'string' ? body.buildId.trim() : ''

  if (!command) {
    res.status(400).json({ error: 'command is required.' })
    return
  }

  if (command.length > 4000) {
    res.status(400).json({ error: 'Command is too long. Keep it under 4000 characters.' })
    return
  }

  if (isCasualStudioCommand(command)) {
    res.status(200).json(casualStudioReply(language))
    return
  }

  const inlineFiles = readFiles(body.files)
  const files = await resolveAgentFiles(req, buildId, inlineFiles)

  if (files.length === 0) {
    res.status(400).json({
      error: isDbConfigured()
        ? 'No project files found. Open the build again or sync files to the cloud.'
        : 'At least one project file is required.',
    })
    return
  }

  if (files.length > 80) {
    res.status(400).json({ error: 'Too many files in one request.' })
    return
  }

  try {
    const result = await runStudioAgent({
      command,
      language,
      buildName: typeof body.buildName === 'string' ? body.buildName : 'Build',
      originalIdea: typeof body.originalIdea === 'string' ? body.originalIdea : '',
      productType: typeof body.productType === 'string' ? body.productType : undefined,
      market: typeof body.market === 'string' ? body.market : undefined,
      files,
      recentMessages: readRecentMessages(body.recentMessages),
    })
    res.status(200).json(result)
  } catch (error) {
    handleApiError(res, error, 'Studio agent')
  }
}

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '1mb',
    },
  },
  maxDuration: 60,
}
