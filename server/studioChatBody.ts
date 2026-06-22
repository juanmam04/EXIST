import { readStudioAgentImages } from './studioAgentImages.js'
import type { StudioChatInput, StudioChatTurn } from './studioChatApi.js'

function readHistory(value: unknown): StudioChatTurn[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((m): m is StudioChatTurn => {
      return (
        m &&
        typeof m === 'object' &&
        (m.role === 'user' || m.role === 'assistant') &&
        typeof m.content === 'string' &&
        m.content.trim().length > 0
      )
    })
    .map((m) => ({ role: m.role, content: m.content.trim().slice(0, 3000) }))
    .slice(-24)
}

export function readStudioChatBody(body: Record<string, unknown>): StudioChatInput | null {
  const command = typeof body.command === 'string' ? body.command.trim() : ''
  if (!command) return null

  const language = body.language === 'es' ? 'es' : 'en'
  const activeVersion =
    typeof body.activeVersion === 'number' && Number.isFinite(body.activeVersion) ?
      Math.floor(body.activeVersion)
    : undefined

  return {
    command,
    language,
    buildName: typeof body.buildName === 'string' ? body.buildName : 'Build',
    originalIdea: typeof body.originalIdea === 'string' ? body.originalIdea : '',
    productType: typeof body.productType === 'string' ? body.productType : undefined,
    market: typeof body.market === 'string' ? body.market : undefined,
    images: readStudioAgentImages(body.images),
    history: readHistory(body.history),
    previewRoute: typeof body.previewRoute === 'string' ? body.previewRoute.slice(0, 80) : undefined,
    activeVersion,
    applyNote: typeof body.applyNote === 'string' ? body.applyNote.trim().slice(0, 1500) : undefined,
  }
}
