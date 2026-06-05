import { GenerationError } from './generateExecutionSystem'

export interface GenerateNameOptions {
  idea: string
  context?: string
  excludeNames?: string[]
}

export async function regenerateProjectNames(
  options: GenerateNameOptions,
): Promise<string[]> {
  let response: Response

  try {
    response = await fetch('/api/generate-name', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(options),
    })
  } catch {
    throw new GenerationError(
      'Could not reach the API. Run npm run dev (frontend + API) and open http://localhost:5173',
    )
  }

  let data: { error?: string; names?: string[] }
  try {
    data = await response.json()
  } catch {
    throw new GenerationError(
      response.ok
        ? 'Invalid response from server.'
        : 'API unavailable. Run npm run dev and use http://localhost:5173.',
    )
  }

  if (!response.ok) {
    throw new GenerationError(data.error ?? 'Failed to generate names.')
  }

  if (!Array.isArray(data.names) || data.names.length === 0) {
    throw new GenerationError('No name suggestions returned. Try again.')
  }

  return data.names
}
