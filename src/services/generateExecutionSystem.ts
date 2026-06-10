import type { BuildConfig } from '../types/buildConfig'
import type { ExecutionSystem } from '../types/executionSystem'
import { apiBadResponseMessage, apiNetworkErrorMessage, apiUrl } from '../lib/api'
import { requireTransformableIdea } from './assessIdeaInput'

export class GenerationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'GenerationError'
  }
}

<<<<<<< HEAD
export async function generateExecutionSystem(
  idea: string,
  config?: BuildConfig,
): Promise<ExecutionSystem> {
=======
export async function generateExecutionSystem(idea: string): Promise<ExecutionSystem> {
  await requireTransformableIdea(idea)

>>>>>>> 0b8b88049ffc5b797f98f54917119975fba3bf83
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
    throw new GenerationError(data.error ?? 'Failed to generate execution system.')
  }

  return data as ExecutionSystem
}
