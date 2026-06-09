import Anthropic from '@anthropic-ai/sdk'
import type { MessageParam } from '@anthropic-ai/sdk/resources/messages/messages'
import type { ThinkIdeaDraft, ThinkResponse } from '../src/types/think.js'
import type { ThinkApiHistoryMessage } from '../src/lib/thinkHistory.js'
import { THINK_SYSTEM_PROMPT } from './thinkPrompt.js'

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

  const message = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 4096,
    system: THINK_SYSTEM_PROMPT,
    messages,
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
}
