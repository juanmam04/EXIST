import Anthropic from '@anthropic-ai/sdk'
import {
  buildNameUserPrompt,
  isValidProjectName,
  NAME_SYSTEM_PROMPT,
  normalizeProjectName,
} from './namePrompt.js'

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
  return text.trim()
}

function parseNames(raw: string): string[] {
  let parsed: unknown
  try {
    parsed = JSON.parse(extractJson(raw))
  } catch {
    throw new Error('AI returned invalid JSON. Try again.')
  }

  if (!parsed || typeof parsed !== 'object' || !Array.isArray((parsed as { names?: unknown }).names)) {
    throw new Error('AI response missing name list. Try again.')
  }

  const seen = new Set<string>()
  const names: string[] = []

  for (const item of (parsed as { names: unknown[] }).names) {
    if (typeof item !== 'string') continue
    const normalized = normalizeProjectName(item)
    const key = normalized.toLowerCase()
    if (!isValidProjectName(normalized) || seen.has(key)) continue
    seen.add(key)
    names.push(normalized)
  }

  return names
}

export async function generateNameOptions(
  idea: string,
  options: { context?: string; excludeNames?: string[] } = {},
): Promise<string[]> {
  const anthropic = getAnthropicClient()
  const exclude = (options.excludeNames ?? []).map(normalizeProjectName).filter(Boolean)

  const message = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 256,
    system: NAME_SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: buildNameUserPrompt(idea, options.context, exclude),
      },
    ],
  })

  const textBlock = message.content.find((block) => block.type === 'text')
  const raw = textBlock?.type === 'text' ? textBlock.text : ''

  if (!raw) {
    throw new Error('AI returned an empty response. Try again.')
  }

  let names = parseNames(raw)

  if (names.length < 3) {
    const retry = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 256,
      system: NAME_SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: buildNameUserPrompt(idea, options.context, [...exclude, ...names]),
        },
      ],
    })

    const retryBlock = retry.content.find((block) => block.type === 'text')
    const retryRaw = retryBlock?.type === 'text' ? retryBlock.text : ''
    if (retryRaw) {
      const extra = parseNames(retryRaw)
      const seen = new Set(names.map((n) => n.toLowerCase()))
      for (const name of extra) {
        if (names.length >= 3) break
        if (!seen.has(name.toLowerCase())) {
          seen.add(name.toLowerCase())
          names.push(name)
        }
      }
    }
  }

  if (names.length === 0) {
    throw new Error('Could not generate valid names. Try again.')
  }

  return names.slice(0, 3)
}
