import { PROGRESS_OUTPUT_KEYS } from './constants'
import type { ProgressOutputs } from './types'

export class ProgressValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ProgressValidationError'
  }
}

const CLICHE_PATTERNS = [
  /excited to announce/i,
  /thrilled to share/i,
  /delighted to/i,
  /proud to announce/i,
  /game[- ]?changer/i,
  /revolutionary/i,
  /synerg(y|ies)/i,
  /leverage(?:ing)?/i,
  /disrupt(ing|ive)?/i,
  /blessed and grateful/i,
  /humbled and honored/i,
  /no fluff/i,
  /here's the thing:/i,
  /let that sink in/i,
  /hot take:/i,
  /unpopular opinion:/i,
  /🚀\s*🚀/,
]

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0
}

export function validateProgressOutputs(data: unknown): ProgressOutputs {
  if (!data || typeof data !== 'object') {
    throw new ProgressValidationError('AI returned invalid progress JSON.')
  }

  const o = data as Record<string, unknown>
  const outputs = {} as ProgressOutputs

  for (const key of PROGRESS_OUTPUT_KEYS) {
    const value = o[key]
    if (!isNonEmptyString(value)) {
      throw new ProgressValidationError(`Missing or empty field: ${key}`)
    }
    outputs[key] = value.trim()
  }

  return outputs
}

export function collectQualityIssues(outputs: ProgressOutputs): string[] {
  const issues: string[] = []

  for (const [key, text] of Object.entries(outputs)) {
    if (text.length < 20) {
      issues.push(`${key} is too short`)
    }
    if (text.length > 4000) {
      issues.push(`${key} is too long`)
    }
    for (const pattern of CLICHE_PATTERNS) {
      if (pattern.test(text)) {
        issues.push(`${key} contains cliché or hype language`)
        break
      }
    }
  }

  if (outputs.casual_tweet.length > 320) {
    issues.push('casual_tweet exceeds X length guidance')
  }

  const normalized = Object.values(outputs).map((t) => t.toLowerCase().trim())
  const unique = new Set(normalized)
  if (unique.size < 3) {
    issues.push('outputs are too similar — each format should feel distinct')
  }

  return issues
}

export function validateProgressQuality(outputs: ProgressOutputs): void {
  const issues = collectQualityIssues(outputs)
  if (issues.length > 0) {
    throw new ProgressValidationError(issues.join('; '))
  }
}
