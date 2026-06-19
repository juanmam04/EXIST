import { STUDIO_RUN_TIMEOUT_MS } from '../lib/studioConfig'
import { apiBadResponseMessage, apiNetworkErrorMessage, apiUrl } from '../lib/api'

const AGENT_FETCH_TIMEOUT_MS = Math.min(STUDIO_RUN_TIMEOUT_MS, 55_000)

export interface StudioAgentFileOperation {
  type: 'create' | 'update' | 'delete'
  path: string
  description: string
  beforeContent?: string
  afterContent: string
}

export interface StudioAgentRequest {
  command: string
  language: 'es' | 'en'
  buildName: string
  originalIdea: string
  productType?: string
  market?: string
  files: { path: string; content: string }[]
  recentMessages?: { role: 'user' | 'assistant'; content: string }[]
}

export interface StudioAgentResponse {
  outcome: 'proposed' | 'clarification' | 'info'
  message: string
  summary: string
  fileOperations: StudioAgentFileOperation[]
}

export async function runStudioAgentApi(body: StudioAgentRequest): Promise<StudioAgentResponse> {
  let res: Response
  try {
    res = await fetch(apiUrl('/api/studio/agent'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(AGENT_FETCH_TIMEOUT_MS),
    })
  } catch {
    throw new Error(apiNetworkErrorMessage())
  }

  const data = (await res.json().catch(() => null)) as StudioAgentResponse | { error?: string } | null

  if (!res.ok) {
    const msg = data && 'error' in data && data.error ? data.error : apiBadResponseMessage()
    throw new Error(msg)
  }

  if (!data || !('outcome' in data)) {
    throw new Error(apiBadResponseMessage())
  }

  return data
}
