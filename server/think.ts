import Anthropic from '@anthropic-ai/sdk'
<<<<<<< HEAD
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

=======
import type { MessageParam } from '@anthropic-ai/sdk/resources/messages/messages'
import type { ThinkIdeaDraft, ThinkResponse } from '../src/types/think.js'
import type { ThinkApiHistoryMessage } from '../src/lib/thinkHistory.js'
import { THINK_SYSTEM_PROMPT } from './thinkPrompt.js'

const MODEL = process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-4-6'

>>>>>>> 0b8b88049ffc5b797f98f54917119975fba3bf83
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

<<<<<<< HEAD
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
=======
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function readString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function readIdeaDraft(value: unknown): ThinkIdeaDraft {
  if (!isRecord(value)) {
    return emptyDraft()
  }
  return {
    targetUser: readString(value.targetUser),
    problem: readString(value.problem),
    insight: readString(value.insight),
    alternatives: readString(value.alternatives),
    solution: readString(value.solution),
    wedge: readString(value.wedge),
    mvp: readString(value.mvp),
    firstUsers: readString(value.firstUsers),
  }
}

function emptyDraft(): ThinkIdeaDraft {
  return {
    targetUser: '',
    problem: '',
    insight: '',
    alternatives: '',
    solution: '',
    wedge: '',
    mvp: '',
    firstUsers: '',
  }
}

function validateThinkResponse(parsed: unknown): parsed is ThinkResponse {
  if (!isRecord(parsed)) return false
  return typeof parsed.critique === 'string' && typeof parsed.refinedIdea === 'string'
}

function buildAnthropicMessages(
  history: ThinkApiHistoryMessage[],
  input: string,
  language: 'es' | 'en',
  locale: string,
  currentDraft?: ThinkIdeaDraft,
): MessageParam[] {
  const messages: MessageParam[] = history.map((m) => ({
    role: m.role === 'user' ? 'user' : 'assistant',
    content: m.content,
  }))

  const draftNote =
    currentDraft && Object.values(currentDraft).some(Boolean)
      ? `\n\n[Borrador actual — actualizalo con TODO el hilo:\n${JSON.stringify(currentDraft, null, 2)}]`
      : ''

  const turnNote =
    history.length > 0
      ? `\n\n[Hay ${history.length} mensajes previos. Leé TODO el hilo. No repitas preguntas.]`
      : ''

  messages.push({
    role: 'user',
    content: `${input}${draftNote}${turnNote}\n\n[Locale del usuario: ${locale}. Respondé en el MISMO idioma que usa en el hilo — español, inglés, portugués, francés, o el que sea. Devolvé SOLO JSON.]`,
  })

  return messages
}

export async function thinkWithAI(
  input: string,
  history: ThinkApiHistoryMessage[] = [],
  language: 'es' | 'en' = 'en',
  locale = 'en',
  ideaDraftFromClient?: ThinkIdeaDraft,
): Promise<ThinkResponse> {
  const anthropic = getAnthropicClient()
  const messages = buildAnthropicMessages(history, input, language, locale, ideaDraftFromClient)
>>>>>>> 0b8b88049ffc5b797f98f54917119975fba3bf83

  const message = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 4096,
    system: THINK_SYSTEM_PROMPT,
<<<<<<< HEAD
    messages: [{ role: 'user', content: buildThinkUserPrompt(req) }],
=======
    messages,
>>>>>>> 0b8b88049ffc5b797f98f54917119975fba3bf83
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

<<<<<<< HEAD
  return parsed
=======
  const ideaDraft = readIdeaDraft(parsed.ideaDraft)

  return {
    critique: readString(parsed.critique),
    refinedIdea: readString(parsed.refinedIdea),
    ideaDraft,
    buildReady: Boolean(parsed.buildReady),
    betterAngle: readString(parsed.betterAngle),
    weakAssumptions: Array.isArray(parsed.weakAssumptions)
      ? parsed.weakAssumptions.filter((v): v is string => typeof v === 'string' && v.trim())
      : [],
    nextQuestion: readString(parsed.nextQuestion),
    language,
  }
>>>>>>> 0b8b88049ffc5b797f98f54917119975fba3bf83
}
