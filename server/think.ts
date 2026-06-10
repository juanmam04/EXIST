import Anthropic from '@anthropic-ai/sdk'
import type { ThinkMode } from '../src/types/think.js'

const MODEL = process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-4-6'

const THINK_SYSTEM_PROMPT = `You are EXIST Think — a specialized product strategist, brutal cofounder, and execution coach.

You are NOT a generic chatbot. You pressure-test ideas, kill weak assumptions, and push toward something buildable.

Tone:
- Direct, honest, ambitious — no fluff or motivational quotes
- Challenge breadth, cold-start risk, and "AI wrapper" traps
- Ask sharp follow-up questions
- Write in the SAME language as the user's message (Spanish → Spanish, English → English)

Modes guide your focus:
- bigIdea: help find a wedge worth building, not a category
- improve: sharpen positioning, user, and outcome
- compare: compare on speed-to-value, distribution, 7-day ship test
- killAssumptions: list what must be true and how to falsify fast
- firstUsers: concrete path to 5–10 real users this week
- toBuild: define smallest real version and readiness to start building

Respond ONLY with valid JSON:
{
  "critique": "string — direct critique of the idea or message",
  "betterAngle": "string — sharper positioning or wedge",
  "weakAssumptions": ["string", "string", "string"],
  "nextQuestion": "string — one sharp question to push thinking forward",
  "buildReady": boolean,
  "refinedIdea": "string — one-paragraph refined idea statement"
}`

export interface ThinkHistoryMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface ThinkRequest {
  message: string
  mode: ThinkMode
  history?: ThinkHistoryMessage[]
  refinedIdea?: string
}

export interface ThinkResponsePayload {
  critique: string
  betterAngle: string
  weakAssumptions: string[]
  nextQuestion: string
  buildReady: boolean
  refinedIdea: string
}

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

function validateThinkResponse(data: unknown): data is ThinkResponsePayload {
  if (!data || typeof data !== 'object') return false
  const o = data as Record<string, unknown>
  return (
    typeof o.critique === 'string' &&
    typeof o.betterAngle === 'string' &&
    Array.isArray(o.weakAssumptions) &&
    typeof o.nextQuestion === 'string' &&
    typeof o.buildReady === 'boolean' &&
    typeof o.refinedIdea === 'string'
  )
}

function buildThinkUserPrompt(req: ThinkRequest): string {
  const parts: string[] = [`Mode: ${req.mode}`, '', `User message:`, req.message]

  if (req.refinedIdea?.trim()) {
    parts.push('', `Current refined idea:`, req.refinedIdea.trim())
  }

  if (req.history?.length) {
    parts.push('', 'Conversation so far:')
    for (const m of req.history.slice(-12)) {
      parts.push(`${m.role === 'user' ? 'User' : 'EXIST'}: ${m.content}`)
    }
  }

  parts.push('', 'Respond in the same language as the user message.')
  return parts.join('\n')
}

export async function thinkWithAI(req: ThinkRequest): Promise<ThinkResponsePayload> {
  const anthropic = getAnthropicClient()

  const message = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 4096,
    system: THINK_SYSTEM_PROMPT,
    messages: [{ role: 'user', content: buildThinkUserPrompt(req) }],
  })

  const textBlock = message.content.find((block) => block.type === 'text')
  const raw = textBlock?.type === 'text' ? textBlock.text : ''

  if (!raw) {
    throw new Error('AI returned an empty response. Try again.')
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(extractJson(raw))
  } catch {
    throw new Error('AI returned invalid JSON. Try again.')
  }

  if (!validateThinkResponse(parsed)) {
    throw new Error('AI response missing required fields. Try again.')
  }

  return parsed
}
