import Anthropic from '@anthropic-ai/sdk'
import { buildUserPrompt, SYSTEM_PROMPT, type BuildContextInput } from './prompt.js'
import { validateExecutionBlueprint, type ExecutionBlueprintPayload } from './validate.js'

const MODEL = process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-4-6'

function getAnthropicClient(): Anthropic {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error('ANTHROPIC_API_KEY is not configured. Add it to your .env file.')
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

async function callModel(idea: string, context?: BuildContextInput): Promise<ExecutionBlueprintPayload> {
  const anthropic = getAnthropicClient()

  const message = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 8192,
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: buildUserPrompt(idea, context) }],
  })

  const textBlock = message.content.find((block) => block.type === 'text')
  const raw = textBlock?.type === 'text' ? textBlock.text : ''

  if (!raw.trim()) {
    throw new Error('AI returned an empty response. Try again.')
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(extractJson(raw))
  } catch {
    throw new Error('AI returned invalid JSON. Try again.')
  }

  if (!validateExecutionBlueprint(parsed)) {
    throw new Error('AI response missing required fields. Try again.')
  }

  return { ...parsed, originalIdea: idea }
}

export async function generateWithAI(
  idea: string,
  context?: BuildContextInput,
): Promise<ExecutionBlueprintPayload> {
  try {
    return await callModel(idea, context)
  } catch (firstError) {
    try {
      return await callModel(idea, context)
    } catch {
      throw firstError instanceof Error ? firstError : new Error('Generation failed.')
    }
  }
}
