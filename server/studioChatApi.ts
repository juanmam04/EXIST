import type Anthropic from '@anthropic-ai/sdk'
import { ANTHROPIC_MODEL, getAnthropicClient } from './anthropicClient.js'
import type { StudioAgentImage } from './studioAgentImages.js'

export interface StudioChatInput {
  command: string
  language: 'es' | 'en'
  buildName: string
  originalIdea: string
  productType?: string
  market?: string
  images?: StudioAgentImage[]
}

const CHAT_SYSTEM = `You are EXIST — a product copilot in Build Studio.
Answer questions about the user's product idea: opinions, gaps, strategy, UX.
Be specific to their product (use the build name and idea). 2-5 short paragraphs max.
Do NOT edit code. End with ONE optional offer to improve the app in code if relevant.`

function extractText(content: Anthropic.ContentBlock[]): string {
  return content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('\n')
    .trim()
}

export async function runStudioChat(input: StudioChatInput): Promise<{ message: string }> {
  const anthropic = getAnthropicClient()

  const text = `Product: ${input.buildName}
Idea: ${input.originalIdea}
${input.productType ? `Type: ${input.productType}` : ''}
${input.market ? `Market: ${input.market}` : ''}
Language: ${input.language === 'es' ? 'Reply in Spanish' : 'Reply in English'}
${input.images?.length ? `\nThe user attached ${input.images.length} image(s). Describe what you see and answer in product terms.` : ''}

User: ${input.command}`

  const content: Anthropic.ContentBlockParam[] = [{ type: 'text', text }]
  for (const img of input.images ?? []) {
    content.push({
      type: 'image',
      source: { type: 'base64', media_type: img.mediaType, data: img.data },
    })
  }

  const response = await anthropic.messages.create({
    model: ANTHROPIC_MODEL,
    max_tokens: 1200,
    system: CHAT_SYSTEM,
    messages: [{ role: 'user', content }],
  })

  const message = extractText(response.content)
  return {
    message:
      message ||
      (input.language === 'es'
        ? 'Contame más sobre qué aspecto querés que analice.'
        : 'Tell me more about what aspect you want me to analyze.'),
  }
}
