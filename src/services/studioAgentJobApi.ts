import { STUDIO_RUN_TIMEOUT_MS } from '../lib/studioConfig'
import { apiNetworkErrorMessage, apiStudioAgentErrorMessage, apiUrl } from '../lib/api'
import i18n from '../i18n/index'
import type { StudioAgentRequest, StudioAgentResponse } from './studioAgentApi'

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

export interface StudioAgentJobView {
  id: string
  status: 'running' | 'completed' | 'failed'
  steps: StudioAgentJobStep[]
  result?: StudioAgentResponse
  error?: string
}

function agentHeaders(userId?: string): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (userId?.trim()) headers['X-User-Id'] = userId.trim()
  return headers
}

function buildAgentPayload(body: StudioAgentRequest): Record<string, unknown> {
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
  if (body.files?.length) payload.files = body.files
  if (body.previewError) payload.previewError = body.previewError
  return payload
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function latestAgentJobStepLabel(steps: StudioAgentJobStep[]): string | null {
  if (!steps.length) return null
  return steps[steps.length - 1]?.label ?? null
}

export async function runStudioAgentJobApi(
  body: StudioAgentRequest,
  onProgress?: (job: StudioAgentJobView) => void,
): Promise<StudioAgentResponse> {
  let createRes: Response
  try {
    createRes = await fetch(apiUrl('/api/studio/agent/jobs'), {
      method: 'POST',
      headers: agentHeaders(body.userId),
      body: JSON.stringify(buildAgentPayload(body)),
      credentials: 'same-origin',
      cache: 'no-store',
    })
  } catch {
    throw new Error(apiNetworkErrorMessage())
  }

  const created = (await createRes.json().catch(() => null)) as StudioAgentJobView | { error?: string; outcome?: string } | null

  if (!createRes.ok) {
    const serverMsg = created && 'error' in created && created.error ? created.error : ''
    throw new Error(serverMsg || apiStudioAgentErrorMessage(createRes.status))
  }

  if (created && 'outcome' in created && typeof created.outcome === 'string') {
    return created as StudioAgentResponse
  }

  if (!created || !('id' in created) || !created.id) {
    throw new Error(apiStudioAgentErrorMessage(createRes.status))
  }

  let job = created as StudioAgentJobView
  onProgress?.(job)

  const deadline = Date.now() + JOB_POLL_MAX_MS
  while (job.status === 'running' && Date.now() < deadline) {
    await sleep(JOB_POLL_INTERVAL_MS)

    let pollRes: Response
    try {
      pollRes = await fetch(apiUrl(`/api/studio/agent/jobs/${encodeURIComponent(job.id)}`), {
        method: 'GET',
        headers: agentHeaders(body.userId),
        credentials: 'same-origin',
        cache: 'no-store',
      })
    } catch {
      throw new Error(apiNetworkErrorMessage())
    }

    const polled = (await pollRes.json().catch(() => null)) as StudioAgentJobView | { error?: string } | null
    if (!pollRes.ok) {
      const serverMsg = polled && 'error' in polled && polled.error ? polled.error : ''
      throw new Error(serverMsg || apiStudioAgentErrorMessage(pollRes.status))
    }

    if (!polled || !('status' in polled)) {
      throw new Error(apiStudioAgentErrorMessage(pollRes.status))
    }

    job = polled
    onProgress?.(job)
  }

  if (job.status === 'completed' && job.result) {
    return job.result
  }

  if (job.status === 'failed') {
    throw new Error(job.error || i18n.t('errors.agentTimeout'))
  }

  throw new Error(i18n.t('errors.agentTimeout'))
}
