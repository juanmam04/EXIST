import type { Response } from 'express'
import { resolveAgentFiles } from './studioAgentResolve.js'
import type { StudioAgentFile } from './studioAgent.js'
import {
  buildJobContextFromBody,
  createStudioAgentResume,
  parseStudioAgentJobResume,
  studioAgentJobPublicView,
  tickStudioAgentResume,
  type StudioAgentJobResume,
} from './studioAgentJobs.js'
import { casualStudioReply, isCasualStudioCommand } from './studioChatGuard.js'
import { readStudioAgentImages } from './studioAgentImages.js'

export interface StudioAgentJobRequestBody {
  buildId?: string
  command?: string
  language?: 'es' | 'en'
  buildName?: string
  originalIdea?: string
  productType?: string
  market?: string
  files?: StudioAgentFile[]
  recentMessages?: { role: 'user' | 'assistant'; content: string }[]
  previewError?: { message: string; source?: string; file?: string }
  images?: unknown
  resume?: unknown
}

function readPreviewError(value: unknown) {
  if (!value || typeof value !== 'object') return undefined
  const message =
    typeof (value as { message?: string }).message === 'string' ?
      (value as { message: string }).message.trim()
    : ''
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

export async function runStudioAgentJobRoute(
  body: StudioAgentJobRequestBody,
  userId: string,
): Promise<
  | { kind: 'casual'; payload: ReturnType<typeof casualStudioReply> }
  | { kind: 'error'; status: number; message: string }
  | { kind: 'ok'; status: number; payload: ReturnType<typeof studioAgentJobPublicView> }
> {
  const buildId = typeof body.buildId === 'string' ? body.buildId.trim() : ''
  const inlineFiles = Array.isArray(body.files) ? body.files : []

  let resume: StudioAgentJobResume | null = parseStudioAgentJobResume(body.resume)

  if (!resume) {
    const command = typeof body.command === 'string' ? body.command.trim() : ''
    if (!command) {
      return { kind: 'error', status: 400, message: 'command is required.' }
    }
    if (command.length > 4000) {
      return { kind: 'error', status: 400, message: 'Command is too long. Keep it under 4000 characters.' }
    }
    if (isCasualStudioCommand(command)) {
      return { kind: 'casual', payload: casualStudioReply(body.language === 'es' ? 'es' : 'en') }
    }

    const context = buildJobContextFromBody({
      command,
      language: body.language,
      buildName: body.buildName,
      originalIdea: body.originalIdea,
      productType: body.productType,
      market: body.market,
      recentMessages: body.recentMessages,
      previewError: readPreviewError(body.previewError),
      images: readStudioAgentImages(body.images),
    })
    if (!context) {
      return { kind: 'error', status: 400, message: 'command is required.' }
    }
    resume = createStudioAgentResume(context)
  }

  const files = await resolveAgentFiles(buildId, userId, inlineFiles)
  if (!files.length) {
    return {
      kind: 'error',
      status: 400,
      message: 'No project files found. Open the build again or sync files to the cloud.',
    }
  }

  const next = await tickStudioAgentResume(resume, files)
  const status = next.status === 'running' ? 202 : 200
  return { kind: 'ok', status, payload: studioAgentJobPublicView(next) }
}

export function sendStudioAgentJobRouteResult(
  res: Response,
  result: Awaited<ReturnType<typeof runStudioAgentJobRoute>>,
): void {
  if (result.kind === 'casual') {
    res.status(200).json(result.payload)
    return
  }
  if (result.kind === 'error') {
    res.status(result.status).json({ error: result.message })
    return
  }
  res.status(result.status).json(result.payload)
}
