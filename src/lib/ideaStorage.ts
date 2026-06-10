import type { Idea } from '../types/idea'

const KEY = 'exist_ideas'

function read(): Idea[] {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Idea[]) : []
  } catch {
    return []
  }
}

function write(ideas: Idea[]) {
  localStorage.setItem(KEY, JSON.stringify(ideas))
}

export function loadIdeas(): Idea[] {
  return read().filter((i) => i?.id && i?.userId)
}

export function saveIdeas(ideas: Idea[]) {
  write(ideas)
}

export function loadIdeasForUser(userId: string): Idea[] {
  return loadIdeas().filter((i) => i.userId === userId)
}
