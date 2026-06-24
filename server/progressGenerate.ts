import Anthropic from '@anthropic-ai/sdk'
import {
  DEFAULT_VOICE,
  MIN_RAW_INPUT_LENGTH,
  PROGRESS_TONES,
  type ProgressTone,
} from '../src/lib/progress-writer/constants.js'
import {
  PROGRESS_JSON_REPAIR_PROMPT,
  PROGRESS_SYSTEM_PROMPT,
  buildProgressQualityRepairPrompt,
  buildProgressUserPrompt,
} from '../src/lib/progress-writer/generation-prompt.js'
import {
  ProgressValidationError,
  collectQualityIssues,
  validateProgressOutputs,
  validateProgressQuality,
} from '../src/lib/progress-writer/generation-quality.js'
import { mockGenerateProgress } from '../src/lib/progress-writer/mock-generate.js'
import type { ProgressGenerateInput, ProgressOutputs } from '../src/lib/progress-writer/types.js'
import {
  getBuildContextForProgress,
  insertProgressUpdate,
  recordProgressUsageEvent,
} from './progressUpdatesRepository.js'

const MODEL = process.env.ANTHROPIC_API_KEY
  ? (process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-4-6')
  : null

export class ProgressInputError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ProgressInputError'
  }
}

export interface ProgressGenerateRequest {
  raw_input?: string
  tone?: string
  voice_preference?: string
  regenerate?: boolean
  variation?: number
}

function extractJson(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/)
  if (fenced) return fenced[1].trim()
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start >= 0 && end > start) return text.slice(start, end + 1)
  return text.trim()
}

function getAnthropicClient(): Anthropic {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error('ANTHROPIC_API_KEY is not configured.')
  }
  return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
}

export function validateProgressGenerateRequest(body: unknown): {
  raw_input: string
  tone: ProgressTone
  voice_preference: string
  regenerate: boolean
  variation?: number
} {
  if (!body || typeof body !== 'object') {
    throw new ProgressInputError('Invalid request body.')
  }

  const raw = body as ProgressGenerateRequest
  const raw_input = typeof raw.raw_input === 'string' ? raw.raw_input.trim() : ''

  if (!raw_input) {
    throw new ProgressInputError('Write what you built first.')
  }
  if (raw_input.length < MIN_RAW_INPUT_LENGTH) {
    throw new ProgressInputError('Add a bit more context.')
  }

  const tone = typeof raw.tone === 'string' ? raw.tone.trim() : ''
  if (!PROGRESS_TONES.includes(tone as ProgressTone)) {
    throw new ProgressInputError('Invalid tone.')
  }

  const voice_preference =
    typeof raw.voice_preference === 'string' && raw.voice_preference.trim()
      ? raw.voice_preference.trim()
      : DEFAULT_VOICE

  return {
    raw_input,
    tone: tone as ProgressTone,
    voice_preference,
    regenerate: Boolean(raw.regenerate),
    variation: typeof raw.variation === 'number' ? raw.variation : undefined,
  }
}

async function callProgressModel(
  input: ProgressGenerateInput,
  repairHint?: string,
): Promise<string> {
  const anthropic = getAnthropicClient()
  const userContent = repairHint
    ? `${buildProgressUserPrompt(input)}\n\n${repairHint}`
    : buildProgressUserPrompt(input)

  const message = await anthropic.messages.create({
    model: MODEL!,
    max_tokens: 4096,
    system: PROGRESS_SYSTEM_PROMPT,
    messages: [{ role: 'user', content: userContent }],
  })

  const textBlock = message.content.find((block) => block.type === 'text')
  const raw = textBlock?.type === 'text' ? textBlock.text : ''
  if (!raw.trim()) {
    throw new Error('AI returned an empty response.')
  }
  return raw
}

function parseAndValidateFields(raw: string): ProgressOutputs {
  let parsed: unknown
  try {
    parsed = JSON.parse(extractJson(raw))
  } catch {
    throw new ProgressValidationError('AI returned invalid JSON.')
  }
  return validateProgressOutputs(parsed)
}

async function generateOutputs(input: ProgressGenerateInput): Promise<ProgressOutputs> {
  if (!MODEL) {
    return mockGenerateProgress(input)
  }

  let rawText: string
  let outputs: ProgressOutputs

  try {
    rawText = await callProgressModel(input)
    outputs = parseAndValidateFields(rawText)
    validateProgressQuality(outputs)
    return outputs
  } catch (firstError) {
    if (!(firstError instanceof ProgressValidationError)) {
      throw firstError
    }
  }

  try {
    rawText = await callProgressModel(input, PROGRESS_JSON_REPAIR_PROMPT)
    outputs = parseAndValidateFields(rawText)
  } catch (secondError) {
    throw secondError
  }

  const qualityIssues = collectQualityIssues(outputs)
  if (qualityIssues.length === 0) {
    return outputs
  }

  try {
    rawText = await callProgressModel(
      input,
      buildProgressQualityRepairPrompt(qualityIssues, JSON.stringify(outputs)),
    )
    outputs = parseAndValidateFields(rawText)
    validateProgressQuality(outputs)
    return outputs
  } catch (thirdError) {
    throw thirdError
  }
}

export async function generateAndSaveProgressUpdate(
  buildId: string,
  userId: string,
  body: unknown,
) {
  const validated = validateProgressGenerateRequest(body)
  const build_context = await getBuildContextForProgress(buildId, userId)
  if (!build_context) {
    throw new Error('Build not found')
  }

  const input: ProgressGenerateInput = {
    ...validated,
    build_context,
  }

  const outputs = await generateOutputs(input)
  recordProgressUsageEvent(userId, buildId)

  return insertProgressUpdate({
    buildId,
    userId,
    rawInput: validated.raw_input,
    tone: validated.tone,
    voice: validated.voice_preference,
    outputs,
  })
}
