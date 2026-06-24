import Anthropic from '@anthropic-ai/sdk'
import type { BlueprintInput, BlueprintResult } from '../src/types/blueprint.js'
import { BLUEPRINT_SYSTEM_PROMPT, buildBlueprintUserPrompt } from './blueprintPrompt.js'
import { BlueprintValidationError, validateBlueprintResult } from './blueprintValidate.js'

const MODEL = process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-4-6'

function getAnthropicClient(): Anthropic {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error('ANTHROPIC_API_KEY is not configured.')
  }
  return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
}

function extractJson(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/)
  if (fenced) return fenced[1].trim()
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start >= 0 && end > start) return text.slice(start, end + 1)
  return text.trim()
}

async function callBlueprintModel(input: BlueprintInput): Promise<BlueprintResult> {
  const anthropic = getAnthropicClient()

  const message = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 4096,
    system: BLUEPRINT_SYSTEM_PROMPT,
    messages: [{ role: 'user', content: buildBlueprintUserPrompt(input) }],
  })

  const textBlock = message.content.find((block) => block.type === 'text')
  const raw = textBlock?.type === 'text' ? textBlock.text : ''

  if (!raw.trim()) {
    throw new Error('AI returned an empty response.')
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(extractJson(raw))
  } catch {
    throw new Error('AI returned invalid JSON.')
  }

  return validateBlueprintResult(parsed)
}

export async function generateBlueprint(input: BlueprintInput): Promise<BlueprintResult> {
  try {
    return await callBlueprintModel(input)
  } catch (firstError) {
    if (firstError instanceof BlueprintValidationError) {
      throw firstError
    }
    try {
      return await callBlueprintModel(input)
    } catch (secondError) {
      if (secondError instanceof BlueprintValidationError) {
        throw secondError
      }
      const msg = secondError instanceof Error ? secondError.message : 'Blueprint generation failed.'
      throw new Error(msg)
    }
  }
}
