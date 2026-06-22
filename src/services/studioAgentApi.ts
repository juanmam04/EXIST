import { STUDIO_RUN_TIMEOUT_MS } from '../lib/studioConfig'
import { apiNetworkErrorMessage, apiStudioAgentErrorMessage, apiUrl } from '../lib/api'
import i18n from '../i18n/index'

/** Slightly under Vercel's 60s function limit. Batch agent uses ~52s server-side. */
const AGENT_FETCH_TIMEOUT_MS = Math.min(STUDIO_RUN_TIMEOUT_MS, 55_000)

export interface StudioAgentFileOperation {
  type: 'create' | 'update' | 'delete'
  path: string
  description: string
  beforeContent?: string
  afterContent: string
}

export interface StudioAgentRequest {
  buildId?: string
  userId?: string
  command: string
  language: 'es' | 'en'
  buildName: string
  originalIdea: string
  productType?: string
  market?: string
  /** Fallback when server cannot load from cloud DB (local dev). */
  files?: { path: string; content: string }[]
  recentMessages?: { role: 'user' | 'assistant'; content: string }[]
  previewError?: { message: string; source?: string; file?: string }
  images?: { mediaType: 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp'; data: string; name?: string }[]
}

export interface StudioAgentResponse {
  outcome: 'proposed' | 'clarification' | 'info'
  message: string
  summary: string
  fileOperations: StudioAgentFileOperation[]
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
  if (body.previewError) {
    payload.previewError = body.previewError
  }
  if (body.images?.length) {
    payload.images = body.images
  }
  // Server loads from DB when buildId is set; inline files are fallback only.
  if (body.files?.length) {
    payload.files = body.files
  }
  return payload
}

export async function runStudioAgentApi(body: StudioAgentRequest): Promise<StudioAgentResponse> {
  let res: Response
  try {
    res = await fetch(apiUrl('/api/studio/agent'), {
      method: 'POST',
      headers: agentHeaders(body.userId),
      body: JSON.stringify(buildAgentPayload(body)),
      credentials: 'same-origin',
      cache: 'no-store',
      signal: AbortSignal.timeout(AGENT_FETCH_TIMEOUT_MS),
    })
  } catch (e) {
    if (e instanceof DOMException && e.name === 'TimeoutError') {
      throw new Error(i18n.t('errors.agentTimeout'))
    }
    throw new Error(apiNetworkErrorMessage())
  }

  const data = (await res.json().catch(() => null)) as StudioAgentResponse | { error?: string } | null

  if (!res.ok) {
    const serverMsg = data && 'error' in data && data.error ? data.error : ''
    const msg = serverMsg || apiStudioAgentErrorMessage(res.status)
    throw new Error(msg)
  }

  if (!data || !('outcome' in data)) {
    throw new Error(apiStudioAgentErrorMessage(res.status))
  }

  return data
}
