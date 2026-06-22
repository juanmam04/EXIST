import type Anthropic from '@anthropic-ai/sdk'
import { ANTHROPIC_MODEL, getAnthropicClient } from './anthropicClient.js'
import type { StudioAgentImage } from './studioAgentImages.js'

export interface StudioChatTurn {
  role: 'user' | 'assistant'
  content: string
}

export interface StudioChatInput {
  command: string
  language: 'es' | 'en'
  buildName: string
  originalIdea: string
  productType?: string
  market?: string
  images?: StudioAgentImage[]
  history?: StudioChatTurn[]
  previewRoute?: string
  activeVersion?: number
  /** Optional context from a code apply the same turn (not shown raw to user). */
  applyNote?: string
}

const CHAT_SYSTEM = `You are EXIST — the user's copilot inside Build Studio.

You are a free-form chat assistant like ChatGPT. No templates. No canned greetings. No ignoring context.

Rules:
- Read the FULL conversation history and respond to the user's LATEST message specifically.
- If they complain about missing CSS, ugly buttons, plain HTML, or broken login — acknowledge THAT exact problem. Never reply with a generic "Hi, I'm your copilot" intro.
- If an apply note says code was changed, explain what was fixed in plain language. If nothing was applied, be honest.
- Match the user's language (Spanish or English).
- Be direct and human. Short paragraphs unless they want depth.

Build Studio context:
- You pair-build a real React app with live preview.
- Code edits happen in a separate step when they ask for changes.
- Do not claim you edited files unless the apply note confirms it.`

function extractText(content: Anthropic.ContentBlock[]): string {
  return content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('\n')
    .trim()
}

function buildProductContext(input: StudioChatInput): string {
  return `[Product: ${input.buildName}
Idea: ${input.originalIdea}
${input.productType ? `Type: ${input.productType}` : ''}
${input.market ? `Market: ${input.market}` : ''}
${input.previewRoute ? `Preview screen: ${input.previewRoute}` : ''}
${input.activeVersion != null ? `Version: v${input.activeVersion}` : ''}
${input.applyNote ? `Apply note (same turn): ${input.applyNote}` : ''}]`
}

export async function runStudioChat(input: StudioChatInput): Promise<{ message: string }> {
  const anthropic = getAnthropicClient()

  const messages: Anthropic.MessageParam[] = []
  const history = (input.history ?? []).slice(-24)

  for (const turn of history) {
    const role = turn.role === 'user' ? 'user' : 'assistant'
    const text = turn.content.trim().slice(0, 3000)
    if (!text) continue
    messages.push({ role, content: text })
  }

  const userText = `${buildProductContext(input)}\n\nUser: ${input.command}`
  const userBlocks: Anthropic.ContentBlockParam[] = [{ type: 'text', text: userText }]
  for (const img of input.images ?? []) {
    userBlocks.push({
      type: 'image',
      source: { type: 'base64', media_type: img.mediaType, data: img.data },
    })
  }
  messages.push({ role: 'user', content: userBlocks })

  const response = await anthropic.messages.create({
    model: ANTHROPIC_MODEL,
    max_tokens: 1800,
    system: CHAT_SYSTEM,
    messages,
  })

  const message = extractText(response.content)
  return {
    message:
      message ||
      (input.language === 'es'
        ? 'Contame más — te escucho.'
        : 'Tell me more — I am listening.'),
  }
}
