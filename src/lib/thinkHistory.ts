import type { ThinkMessage } from '../types/think'

/** Payload mínimo y estable para /api/think — sin nested response */
export type ThinkApiHistoryMessage = {
  id: string
  role: 'user' | 'exist'
  content: string
  createdAt: string
}

export function toThinkApiHistory(messages: ThinkMessage[]): ThinkApiHistoryMessage[] {
  return messages.map((m) => ({
    id: m.id,
    role: m.role,
    content: m.content,
    createdAt: m.createdAt,
  }))
}

export function parseThinkApiHistory(raw: unknown): ThinkApiHistoryMessage[] {
  if (!Array.isArray(raw)) return []

  const out: ThinkApiHistoryMessage[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const m = item as Partial<ThinkApiHistoryMessage>
    const role = m.role === 'user' || m.role === 'exist' ? m.role : null
    const content = typeof m.content === 'string' ? m.content.trim() : ''
    if (!role || !content) continue
    out.push({
      id: typeof m.id === 'string' ? m.id : crypto.randomUUID(),
      role,
      content,
      createdAt: typeof m.createdAt === 'string' ? m.createdAt : new Date().toISOString(),
    })
  }
  return out
}
