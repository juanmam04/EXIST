import type { BuildConfig } from '../types/buildConfig'
import type { ExecutionBlueprint } from '../types/executionBlueprint'
import { apiBadResponseMessage, apiNetworkErrorMessage, apiUrl } from '../lib/api'
import { requireTransformableIdea } from './assessIdeaInput'

export class GenerationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'GenerationError'
  }
}

export async function generateExecutionBlueprint(
  idea: string,
  config?: BuildConfig,
): Promise<ExecutionBlueprint> {
  await requireTransformableIdea(idea)

  let response: Response

  const context = config
    ? {
        productType: config.productType,
        country: config.country,
        market: config.market,
        language: config.language,
        currency: config.currency,
        modules: config.modules,
        stack: config.stack,
      }
    : undefined

  try {
    response = await fetch(apiUrl('/api/generate'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idea, context }),
    })
  } catch {
    throw new GenerationError(apiNetworkErrorMessage())
  }

  let data: { error?: string }
  try {
    data = await response.json()
  } catch {
    throw new GenerationError(response.ok ? 'Invalid response from server.' : apiBadResponseMessage())
  }

  if (!response.ok) {
    throw new GenerationError(data.error ?? 'Failed to generate execution blueprint.')
  }

  return data as ExecutionBlueprint
}

/** @deprecated alias */
export const generateExecutionSystem = generateExecutionBlueprint
