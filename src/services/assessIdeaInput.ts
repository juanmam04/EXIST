import {
  analyzeIdeaTransformability,
  quickValidateIdeaInput,
  type IdeaValidationResult,
} from '../lib/validateIdeaInput'

export class IdeaInputError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'IdeaInputError'
  }
}

function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason ?? new DOMException('Aborted', 'AbortError'))
      return
    }
    const id = setTimeout(resolve, ms)
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(id)
        reject(signal.reason ?? new DOMException('Aborted', 'AbortError'))
      },
      { once: true },
    )
  })
}

/** AI-style review before spending tokens on generation or think */
export async function assessIdeaInput(
  input: string,
  signal?: AbortSignal,
): Promise<IdeaValidationResult> {
  const quick = quickValidateIdeaInput(input)
  if (!quick.valid) return quick

  await delay(350 + Math.random() * 350, signal)

  return analyzeIdeaTransformability(input)
}

export async function requireTransformableIdea(
  input: string,
  signal?: AbortSignal,
): Promise<void> {
  const result = await assessIdeaInput(input, signal)
  if (!result.valid) throw new IdeaInputError(result.reason)
}
