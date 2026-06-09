import Anthropic from '@anthropic-ai/sdk'
import type { ThinkIdeaDraft, ThinkMessage, ThinkResponse } from '../src/types/think.js'
import { buildThinkUserPrompt, THINK_SYSTEM_PROMPT } from './thinkPrompt.js'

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
    return { targetUser: '', problem: '', solution: '', mvp: '' }
  }
  return {
    targetUser: readString(value.targetUser),
    problem: readString(value.problem),
    solution: readString(value.solution),
    mvp: readString(value.mvp),
  }
}

function validateThinkResponse(parsed: unknown): parsed is ThinkResponse {
  if (!isRecord(parsed)) return false
  return typeof parsed.critique === 'string' && typeof parsed.refinedIdea === 'string'
}

function lastIdeaDraft(history: ThinkMessage[]): ThinkIdeaDraft | undefined {
  const last = [...history].reverse().find((m) => m.role === 'exist' && m.response?.ideaDraft)
  return last?.response?.ideaDraft
}

export async function thinkWithAI(
  input: string,
  history: ThinkMessage[] = [],
  language: 'es' | 'en' = 'en',
): Promise<ThinkResponse> {
  const anthropic = getAnthropicClient()
  const apiHistory = history.map((m) => ({
    role: m.role,
    content: m.role === 'exist' ? m.content : m.content,
  }))
  const currentDraft = lastIdeaDraft(history)

  const message = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 2048,
    system: THINK_SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: buildThinkUserPrompt(input, apiHistory, language, currentDraft),
      },
    ],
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
      ? parsed.weakAssumptions.filter((v): v is string => typeof v === 'string')
      : [],
    nextQuestion: readString(parsed.nextQuestion),
    language,
  }
}
