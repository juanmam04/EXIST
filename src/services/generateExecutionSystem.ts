import type { ExecutionSystem } from '../types/executionSystem'

export class GenerationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'GenerationError'
  }
}

export async function generateExecutionSystem(idea: string): Promise<ExecutionSystem> {
  let response: Response

  try {
    response = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idea }),
    })
  } catch {
    throw new GenerationError(
      'Could not reach the API. Run npm run dev (frontend + API) and open http://localhost:5173',
    )
  }

  let data: { error?: string }
  try {
    data = await response.json()
  } catch {
    throw new GenerationError(
      response.ok
        ? 'Invalid response from server.'
        : 'API unavailable. Run npm run dev and use http://localhost:5173 (not an old port).',
    )
  }

  if (!response.ok) {
    throw new GenerationError(data.error ?? 'Failed to generate execution system.')
  }

  return data as ExecutionSystem
}
