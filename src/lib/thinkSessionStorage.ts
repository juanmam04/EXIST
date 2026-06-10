import type { ThinkIdeaDraft, ThinkMessage, ThinkReadiness } from '../types/think'
import { EMPTY_IDEA_DRAFT } from './synthesizeThinkIdea'

const STORAGE_KEY = 'exist_think_session'

export interface ThinkSession {
  messages: ThinkMessage[]
  lastRefinedIdea: string
  ideaDraft: ThinkIdeaDraft
  buildReady: boolean
  betterAngle: string
  weakAssumptions: string[]
  readiness: ThinkReadiness
  updatedAt: string
}

function isThinkMessage(value: unknown): value is ThinkMessage {
  if (!value || typeof value !== 'object') return false
  const m = value as ThinkMessage
  return (
    typeof m.id === 'string' &&
    (m.role === 'user' || m.role === 'exist') &&
    typeof m.content === 'string' &&
    typeof m.createdAt === 'string'
  )
}

function readIdeaDraft(value: unknown): ThinkIdeaDraft {
  if (!value || typeof value !== 'object') return { ...EMPTY_IDEA_DRAFT }
  const d = value as Partial<ThinkIdeaDraft>
  return {
    targetUser: typeof d.targetUser === 'string' ? d.targetUser : '',
    problem: typeof d.problem === 'string' ? d.problem : '',
    insight: typeof d.insight === 'string' ? d.insight : '',
    alternatives: typeof d.alternatives === 'string' ? d.alternatives : '',
    solution: typeof d.solution === 'string' ? d.solution : '',
    wedge: typeof d.wedge === 'string' ? d.wedge : '',
    mvp: typeof d.mvp === 'string' ? d.mvp : '',
    firstUsers: typeof d.firstUsers === 'string' ? d.firstUsers : '',
  }
}

function parseSession(raw: unknown): ThinkSession | null {
  if (!raw || typeof raw !== 'object') return null
  const s = raw as Partial<ThinkSession>
  const messages = Array.isArray(s.messages) ? s.messages.filter(isThinkMessage) : []
  if (!messages.length) return null

  return {
    messages,
    lastRefinedIdea: typeof s.lastRefinedIdea === 'string' ? s.lastRefinedIdea : '',
    ideaDraft: readIdeaDraft(s.ideaDraft),
    buildReady: Boolean(s.buildReady),
    betterAngle: typeof s.betterAngle === 'string' ? s.betterAngle : '',
    weakAssumptions: Array.isArray(s.weakAssumptions)
      ? s.weakAssumptions.filter((v): v is string => typeof v === 'string')
      : [],
    readiness: s.readiness === 'ready' ? 'ready' : 'drafting',
    updatedAt: typeof s.updatedAt === 'string' ? s.updatedAt : new Date().toISOString(),
  }
}

export function loadThinkSession(): ThinkSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return parseSession(JSON.parse(raw))
  } catch {
    return null
  }
}

export function saveThinkSession(session: Omit<ThinkSession, 'updatedAt'>): void {
  try {
    const payload: ThinkSession = {
      ...session,
      updatedAt: new Date().toISOString(),
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
  } catch {
    /* quota or private mode */
  }
}

export function clearThinkSession(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    /* ignore */
  }
}
