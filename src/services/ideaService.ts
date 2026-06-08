import type { CreateIdeaInput, Idea, RefinedIdeaOutput } from '../types/idea'
import { mockRefinedIdeaFromHistory } from '../lib/mockRefinedIdea'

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
  if (!userId) return ideas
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

export function archiveIdea(id: string): Idea | null {
  return updateIdea(id, { status: 'archived' })
}

export function convertIdeaToBuild(id: string, buildId: string): Idea | null {
  return updateIdea(id, { status: 'converted', convertedBuildId: buildId })
}

export async function generateRefinedIdeaFromHistory(id: string): Promise<RefinedIdeaOutput | null> {
  const idea = getIdeaById(id)
  if (!idea) return null
  await new Promise((r) => setTimeout(r, 900))
  return mockRefinedIdeaFromHistory(idea)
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

export function applyRefinedToIdea(id: string, refined: RefinedIdeaOutput): Idea | null {
  return updateIdea(id, {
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
    status: 'ready_to_build',
  })
}
