import type { BlueprintInput, BlueprintResult } from '../types/blueprint'
import { apiUrl, apiNetworkErrorMessage, apiBadResponseMessage } from '../lib/api'

export class BlueprintError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'BlueprintError'
  }
}

function isBlueprintResult(data: unknown): data is BlueprintResult {
  if (!data || typeof data !== 'object') return false
  const o = data as Record<string, unknown>
  return (
    typeof o.product_promise === 'string' &&
    typeof o.mvp_scope === 'string' &&
    Array.isArray(o.build_first) &&
    Array.isArray(o.seven_day_plan)
  )
}

export async function generateBlueprint(input: BlueprintInput): Promise<BlueprintResult> {
  let res: Response
  try {
    res = await fetch(apiUrl('/api/blueprint'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    })
  } catch {
    throw new BlueprintError(apiNetworkErrorMessage())
  }

  let body: unknown
  try {
    body = await res.json()
  } catch {
    throw new BlueprintError(apiBadResponseMessage())
  }

  if (!res.ok) {
    const err =
      body && typeof body === 'object' && 'error' in body && typeof body.error === 'string'
        ? body.error
        : apiBadResponseMessage()
    throw new BlueprintError(err)
  }

  if (!isBlueprintResult(body)) {
    throw new BlueprintError('Received an incomplete blueprint. Try again.')
  }

  return body
}
