import { randomUUID } from 'node:crypto'
import { runStudioAgentBatch } from './studioAgentBatch.js'
import { isLargeScopeRequest } from './studioAgentScope.js'
import {
  advanceAgentRun,
  buildAgentResult,
  createAgentRunState,
  JOB_MAX_TOTAL_ITERATIONS,
  JOB_TICK_MAX_ITERATIONS,
  JOB_TICK_WALL_MS,
  type SerializableAgentState,
  type StudioAgentFile,
  type StudioAgentInput,
  type StudioAgentJobStep,
  type StudioAgentPreviewError,
  type StudioAgentResult,
} from './studioAgent.js'
import type { StudioAgentImage } from './studioAgentImages.js'

export type StudioAgentJobStatus = 'running' | 'completed' | 'failed'

/** Serializable job context — files are resolved on each tick from buildId / inline. */
export interface StudioAgentJobContext {
  command: string
  language: 'es' | 'en'
  buildName: string
  originalIdea: string
  productType?: string
  market?: string
  recentMessages?: { role: 'user' | 'assistant'; content: string }[]
  previewError?: StudioAgentPreviewError
  images?: StudioAgentImage[]
}

/** Stateless resume blob — client stores and sends back on each poll (Vercel-safe). */
export interface StudioAgentJobResume {
  id: string
  status: StudioAgentJobStatus
  steps: StudioAgentJobStep[]
  context: StudioAgentJobContext
  agentState?: SerializableAgentState
  batchAttempted: boolean
  result?: StudioAgentResult
  error?: string
}

export function createStudioAgentResume(context: StudioAgentJobContext): StudioAgentJobResume {
  return {
    id: randomUUID(),
    status: 'running',
    steps: [],
    context,
    batchAttempted: false,
  }
}

function contextToInput(context: StudioAgentJobContext, files: StudioAgentFile[]): StudioAgentInput {
  return {
    command: context.command,
    language: context.language,
    buildName: context.buildName,
    originalIdea: context.originalIdea,
    productType: context.productType,
    market: context.market,
    files,
    recentMessages: context.recentMessages,
    previewError: context.previewError,
    images: context.images,
  }
}

export async function tickStudioAgentResume(
  resume: StudioAgentJobResume,
  files: StudioAgentFile[],
): Promise<StudioAgentJobResume> {
  if (resume.status !== 'running') return resume

  const input = contextToInput(resume.context, files)

  try {
    if (!resume.batchAttempted && isLargeScopeRequest(input.command)) {
      resume.batchAttempted = true
      try {
        const batch = await runStudioAgentBatch(input)
        if (batch.fileOperations.length > 0) {
          resume.steps.push({
            id: randomUUID(),
            type: 'thinking',
            label: input.language === 'es' ? 'Cambios listos' : 'Changes ready',
            at: new Date().toISOString(),
          })
          resume.status = 'completed'
          resume.result = batch
          return resume
        }
      } catch (error) {
        console.warn('[EXIST] Batch agent job failed, continuing iteratively:', error)
      }
    }

    if (!resume.agentState) {
      resume.agentState = createAgentRunState(input)
    }

    const advanced = await advanceAgentRun(input, resume.agentState, {
      maxIterations: JOB_TICK_MAX_ITERATIONS,
      wallMs: JOB_TICK_WALL_MS,
      maxTotalIterations: JOB_MAX_TOTAL_ITERATIONS,
    })

    resume.agentState = advanced.state
    resume.steps.push(...advanced.steps)

    const reachedLimit = resume.agentState.iterations >= JOB_MAX_TOTAL_ITERATIONS
    if (advanced.done || reachedLimit) {
      resume.status = 'completed'
      resume.result = buildAgentResult(input, resume.agentState)
    }
  } catch (error) {
    resume.status = 'failed'
    resume.error = error instanceof Error ? error.message : 'Studio agent job failed.'
    console.error('[EXIST] Studio agent job error:', resume.error)
  }

  return resume
}

export function studioAgentJobPublicView(resume: StudioAgentJobResume): {
  id: string
  status: StudioAgentJobStatus
  steps: StudioAgentJobStep[]
  result?: StudioAgentResult
  error?: string
  resume: StudioAgentJobResume
} {
  return {
    id: resume.id,
    status: resume.status,
    steps: resume.steps,
    result: resume.result,
    error: resume.error,
    resume,
  }
}

export function parseStudioAgentJobResume(value: unknown): StudioAgentJobResume | null {
  if (!value || typeof value !== 'object') return null
  const r = value as StudioAgentJobResume
  if (typeof r.id !== 'string' || !r.id.trim()) return null
  if (r.status !== 'running' && r.status !== 'completed' && r.status !== 'failed') return null
  if (!r.context || typeof r.context !== 'object') return null
  if (typeof r.context.command !== 'string' || !r.context.command.trim()) return null
  if (r.context.language !== 'es' && r.context.language !== 'en') return null
  if (!Array.isArray(r.steps)) return null
  if (typeof r.batchAttempted !== 'boolean') return null
  return r
}

export function buildJobContextFromBody(body: {
  command?: string
  language?: 'es' | 'en'
  buildName?: string
  originalIdea?: string
  productType?: string
  market?: string
  recentMessages?: { role: 'user' | 'assistant'; content: string }[]
  previewError?: StudioAgentPreviewError
  images?: StudioAgentImage[]
}): StudioAgentJobContext | null {
  const command = typeof body.command === 'string' ? body.command.trim() : ''
  if (!command) return null
  return {
    command,
    language: body.language === 'es' ? 'es' : 'en',
    buildName: typeof body.buildName === 'string' ? body.buildName : 'Build',
    originalIdea: typeof body.originalIdea === 'string' ? body.originalIdea : '',
    productType: typeof body.productType === 'string' ? body.productType : undefined,
    market: typeof body.market === 'string' ? body.market : undefined,
    recentMessages: body.recentMessages,
    previewError: body.previewError,
    images: body.images,
  }
}
