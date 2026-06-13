import type { CreateIdeaInput, Idea, IdeaConversationMessage, RefinedIdeaOutput } from '../types/idea'
import type { ThinkIdeaDraft } from '../types/think'
import { apiBadResponseMessage, apiNetworkErrorMessage, apiUrl } from '../lib/api'
import { toThinkApiHistory } from '../lib/thinkHistory'

const STORAGE_KEY = 'exist_ideas'

function readAll(): Idea[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as Idea[]) : []
  } catch {
    return []
  }
}

function writeAll(ideas: Idea[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(ideas))
}

function defaultIdeaFields(data: CreateIdeaInput): Omit<Idea, 'id' | 'createdAt' | 'updatedAt'> {
  return {
    userId: data.userId ?? null,
    title: data.title,
    rawText: data.rawText,
    summary: data.summary ?? '',
    problem: data.problem ?? '',
    targetUser: data.targetUser ?? '',
    productType: data.productType ?? '',
    market: data.market ?? '',
    country: data.country ?? '',
    language: data.language ?? '',
    currency: data.currency ?? '',
    monetization: data.monetization ?? '',
    risks: data.risks ?? [],
    assumptions: data.assumptions ?? [],
    firstUsers: data.firstUsers ?? '',
    possibleNames: data.possibleNames ?? [],
    mvpSummary: data.mvpSummary ?? '',
    phaseTwoSummary: data.phaseTwoSummary ?? '',
    conversationHistory: data.conversationHistory ?? [],
    status: data.status ?? 'saved',
    convertedBuildId: data.convertedBuildId ?? null,
  }
}

function patchFromDraft(draft?: ThinkIdeaDraft) {
  if (!draft) return {}
  return {
    targetUser: draft.targetUser || undefined,
    problem: draft.problem || undefined,
    summary: draft.solution ? draft.solution : undefined,
    mvpSummary: draft.mvp || undefined,
    phaseTwoSummary: draft.wedge || undefined,
    firstUsers: draft.firstUsers || undefined,
  }
}

export function createIdea(data: CreateIdeaInput): Idea {
  const now = new Date().toISOString()
  const idea: Idea = {
    id: crypto.randomUUID(),
    ...defaultIdeaFields(data),
    createdAt: now,
    updatedAt: now,
  }
  const ideas = readAll()
  ideas.unshift(idea)
  writeAll(ideas)
  return idea
}

export function getIdeas(userId?: string | null): Idea[] {
  const ideas = readAll()
  if (!userId) return ideas.filter((i) => i.status !== 'archived')
  return ideas.filter((i) => i.userId === userId && i.status !== 'archived')
}

export function getIdeaById(id: string): Idea | null {
  return readAll().find((i) => i.id === id) ?? null
}

export function updateIdea(id: string, data: Partial<Idea>): Idea | null {
  const ideas = readAll()
  const index = ideas.findIndex((i) => i.id === id)
  if (index === -1) return null

  const updated: Idea = {
    ...ideas[index],
    ...data,
    id: ideas[index].id,
    createdAt: ideas[index].createdAt,
    updatedAt: new Date().toISOString(),
  }
  ideas[index] = updated
  writeAll(ideas)
  return updated
}

export function appendConversationMessages(
  id: string,
  userMsg: IdeaConversationMessage,
  existMsg: IdeaConversationMessage,
  meta?: { refinedIdea?: string; ideaDraft?: ThinkIdeaDraft },
): Idea | null {
  const idea = getIdeaById(id)
  if (!idea) return null

  const userTexts = [...idea.conversationHistory, userMsg]
    .filter((m) => m.role === 'user')
    .map((m) => m.content)
    .join('\n\n')

  return updateIdea(id, {
    conversationHistory: [...idea.conversationHistory, userMsg, existMsg],
    rawText: userTexts,
    summary: meta?.refinedIdea || idea.summary,
    ...patchFromDraft(meta?.ideaDraft),
    assumptions: existMsg.response?.weakAssumptions ?? idea.assumptions,
    status:
      existMsg.response?.buildReady
        ? 'ready_to_build'
        : idea.status === 'exploring'
          ? 'saved'
          : idea.status,
  })
}

export function syncIdeaFromThink(
  id: string,
  messages: IdeaConversationMessage[],
  meta: { refinedIdea: string; ideaDraft?: ThinkIdeaDraft; buildReady: boolean },
): Idea | null {
  const userTexts = messages
    .filter((m) => m.role === 'user')
    .map((m) => m.content)
    .join('\n\n')

  return updateIdea(id, {
    conversationHistory: messages,
    rawText: userTexts,
    summary: meta.refinedIdea,
    ...patchFromDraft(meta.ideaDraft),
    status: meta.buildReady ? 'ready_to_build' : undefined,
  })
}

export function archiveIdea(id: string): Idea | null {
  return updateIdea(id, { status: 'archived' })
}

export function convertIdeaToBuild(id: string, buildId: string): Idea | null {
  return updateIdea(id, { status: 'converted', convertedBuildId: buildId })
}

export async function generateRefinedIdeaFromHistory(id: string): Promise<RefinedIdeaOutput | null> {
  const idea = getIdeaById(id)
  if (!idea) return null

  let res: Response
  try {
    res = await fetch(apiUrl('/api/refine-idea'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        history: toThinkApiHistory(
          idea.conversationHistory.map((m) => ({
            id: m.id,
            role: m.role,
            content: m.content,
            createdAt: m.createdAt,
          })),
        ),
        rawText: idea.rawText,
      }),
    })
  } catch {
    throw new Error(apiNetworkErrorMessage())
  }

  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as { error?: string } | null
    throw new Error(data?.error ?? apiBadResponseMessage())
  }

  return (await res.json()) as RefinedIdeaOutput
}

export function saveRefinedVersion(id: string, refined: RefinedIdeaOutput, mode: 'replace' | 'new'): Idea {
  const idea = getIdeaById(id)
  if (!idea) throw new Error('Idea not found')

  const patch = {
    title: refined.title,
    summary: refined.oneLineConcept,
    targetUser: refined.targetUser,
    problem: refined.problem,
    productType: refined.productType,
    mvpSummary: refined.mvp,
    phaseTwoSummary: refined.phase2,
    risks: refined.risks,
    monetization: refined.monetization,
    firstUsers: refined.firstUsers,
    status: 'refined' as const,
  }

  if (mode === 'replace') {
    const updated = updateIdea(id, patch)
    if (!updated) throw new Error('Idea not found')
    return updated
  }

  return createIdea({
    ...idea,
    ...patch,
    userId: idea.userId,
    rawText: idea.rawText,
    conversationHistory: [...idea.conversationHistory],
    convertedBuildId: null,
    status: 'refined',
  })
}
