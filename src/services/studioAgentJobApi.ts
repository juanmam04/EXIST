import { STUDIO_RUN_TIMEOUT_MS } from '../lib/studioConfig'
import { apiStudioAgentErrorMessage, apiUrl } from '../lib/api'
import i18n from '../i18n/index'
import { runStudioAgentApi, type StudioAgentRequest, type StudioAgentResponse } from './studioAgentApi'

/** Cursor-style jobs can run several minutes across poll ticks. */
const JOB_POLL_INTERVAL_MS = 1500
const JOB_POLL_MAX_MS = Math.max(STUDIO_RUN_TIMEOUT_MS, 300_000)

export interface StudioAgentJobStep {
  id: string
  type: 'thinking' | 'tool'
  label: string
  toolName?: string
  at: string
}

export interface StudioAgentJobResume {
  id: string
  status: 'running' | 'completed' | 'failed'
  steps: StudioAgentJobStep[]
  context: {
    command: string
    language: 'es' | 'en'
    buildName: string
    originalIdea: string
    productType?: string
    market?: string
    recentMessages?: { role: 'user' | 'assistant'; content: string }[]
    previewError?: { message: string; source?: string; file?: string }
    images?: { mediaType: 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp'; data: string; name?: string }[]
  }
  batchAttempted: boolean
  result?: StudioAgentResponse
  error?: string
  agentState?: unknown
}

export interface StudioAgentJobView {
  id: string
  status: 'running' | 'completed' | 'failed'
  steps: StudioAgentJobStep[]
  result?: StudioAgentResponse
  error?: string
  resume?: StudioAgentJobResume
}

function agentHeaders(userId?: string): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (userId?.trim()) headers['X-User-Id'] = userId.trim()
  return headers
}

function buildJobPayload(body: StudioAgentRequest, resume?: StudioAgentJobResume): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    buildId: body.buildId,
    command: body.command,
    language: body.language,
    buildName: body.buildName,
    originalIdea: body.originalIdea,
    productType: body.productType,
    market: body.market,
    recentMessages: body.recentMessages,
  }
  if (!resume) {
    if (body.files?.length) payload.files = body.files
    if (body.images?.length) payload.images = body.images
  }
  if (body.previewError) payload.previewError = body.previewError
  if (resume) payload.resume = resume
  return payload
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function latestAgentJobStepLabel(steps: StudioAgentJobStep[]): string | null {
  if (!steps.length) return null
  return steps[steps.length - 1]?.label ?? null
}

function shouldFallbackToSyncAgent(error: string): boolean {
  const lower = error.toLowerCase()
  return (
    lower.includes('job not found') ||
    lower.includes('expired') ||
    lower.includes('use post') ||
    lower.includes('timeout') ||
    lower.includes('timed out') ||
    lower.includes('network_error')
  )
}

async function postStudioAgentJob(
  body: StudioAgentRequest,
  resume?: StudioAgentJobResume,
): Promise<StudioAgentJobView> {
  let res: Response
  try {
    res = await fetch(apiUrl('/api/studio/agent/jobs'), {
      method: 'POST',
      headers: agentHeaders(body.userId),
      body: JSON.stringify(buildJobPayload(body, resume)),
      credentials: 'same-origin',
      cache: 'no-store',
    })
  } catch {
    throw new Error('network_error')
  }

  const data = (await res.json().catch(() => null)) as StudioAgentJobView | { error?: string; outcome?: string } | null

  if (!res.ok) {
    const serverMsg = data && 'error' in data && data.error ? data.error : ''
    throw new Error(serverMsg || apiStudioAgentErrorMessage(res.status))
  }

  if (data && 'outcome' in data && typeof data.outcome === 'string') {
    return { id: 'sync', status: 'completed', steps: [], result: data as StudioAgentResponse }
  }

  if (!data || !('status' in data) || !data.resume) {
    throw new Error(apiStudioAgentErrorMessage(res.status))
  }

  return data
}

export async function runStudioAgentJobApi(
  body: StudioAgentRequest,
  onProgress?: (job: StudioAgentJobView) => void,
): Promise<StudioAgentResponse> {
  try {
    let job = await postStudioAgentJob(body)
    onProgress?.(job)

    if (job.status === 'completed' && job.result) {
      return job.result
    }

    let resume = job.resume
    const deadline = Date.now() + JOB_POLL_MAX_MS

    while (resume && resume.status === 'running' && Date.now() < deadline) {
      await sleep(JOB_POLL_INTERVAL_MS)
      job = await postStudioAgentJob(body, resume)
      resume = job.resume
      onProgress?.(job)
    }

    if (resume?.status === 'completed' && resume.result) {
      return resume.result
    }

    if (resume?.status === 'failed') {
      throw new Error(resume.error || i18n.t('errors.agentTimeout'))
    }

    throw new Error(i18n.t('errors.agentTimeout'))
  } catch (jobErr) {
    const message = jobErr instanceof Error ? jobErr.message : String(jobErr)
    if (!shouldFallbackToSyncAgent(message)) {
      throw jobErr instanceof Error ? jobErr : new Error(message)
    }

    console.warn('[EXIST] Agent job failed, falling back to sync agent:', message)
    return runStudioAgentApi(body)
  }
}

/** Vision + tools is slow — use background jobs first when images are attached. */
export async function runStudioAgentSmart(
  body: StudioAgentRequest,
  onProgress?: (job: StudioAgentJobView) => void,
): Promise<StudioAgentResponse> {
  if (body.images?.length) {
    try {
      return await runStudioAgentJobApi(body, onProgress)
    } catch (jobErr) {
      const jobMsg = jobErr instanceof Error ? jobErr.message : String(jobErr)
      console.warn('[EXIST] Vision agent job failed, trying sync:', jobMsg)
      if (!shouldFallbackToSyncAgent(jobMsg)) {
        throw jobErr instanceof Error ? jobErr : new Error(jobMsg)
      }
    }
  }

  try {
    return await runStudioAgentApi(body)
  } catch (syncErr) {
    const syncMsg = syncErr instanceof Error ? syncErr.message : String(syncErr)
    if (!shouldFallbackToSyncAgent(syncMsg)) {
      throw syncErr instanceof Error ? syncErr : new Error(syncMsg)
    }
    console.warn('[EXIST] Sync agent timed out, trying background job:', syncMsg)
    return runStudioAgentJobApi(body, onProgress)
  }
}
