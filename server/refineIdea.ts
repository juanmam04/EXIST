import Anthropic from '@anthropic-ai/sdk'
import type { RefinedIdeaOutput } from '../src/types/idea.js'
import type { ThinkApiHistoryMessage } from '../src/lib/thinkHistory.js'
import { resolveChatLanguageFromText } from '../src/lib/resolveChatLanguage.js'

const MODEL = process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-4-6'

const REFINE_PROMPT = `You are EXIST — a product strategist. Given a full Think conversation, produce ONE structured refined idea.

Respond ONLY with valid JSON:
{
  "title": "string — short product name",
  "oneLineConcept": "string — one paragraph pitch",
  "targetUser": "string",
  "problem": "string",
  "productType": "string",
  "mvp": "string — smallest real v1",
  "phase2": "string",
  "risks": ["string"],
  "whyNow": "string",
  "firstUsers": "string",
  "monetization": "string"
}

Write ALL fields in the same language as the conversation.`

function getAnthropicClient(): Anthropic {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error('ANTHROPIC_API_KEY is not configured.')
  }
  return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
}

function extractJson(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/)
  if (fenced) return fenced[1].trim()
  return text.trim()
}

export async function refineIdeaFromHistory(
  history: ThinkApiHistoryMessage[],
  rawText: string,
): Promise<RefinedIdeaOutput> {
  const anthropic = getAnthropicClient()
  const thread = history
    .map((m) => `${m.role === 'user' ? 'User' : 'EXIST'}: ${m.content}`)
    .join('\n')
  const lang = resolveChatLanguageFromText(rawText || thread)

  const message = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 2048,
    system: REFINE_PROMPT,
    messages: [
      {
        role: 'user',
        content: `Language: ${lang === 'es' ? 'Spanish' : 'English'}\n\nConversation:\n${thread}\n\nRaw notes:\n${rawText}`,
      },
    ],
  })

  const textBlock = message.content.find((b) => b.type === 'text')
  const raw = textBlock?.type === 'text' ? textBlock.text : ''
  if (!raw) throw new Error('AI returned an empty response.')

  const parsed = JSON.parse(extractJson(raw)) as RefinedIdeaOutput
  if (!parsed.title || !parsed.oneLineConcept) {
    throw new Error('AI response missing required fields.')
  }
  return parsed
}
