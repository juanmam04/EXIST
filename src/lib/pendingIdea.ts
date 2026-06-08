const KEY = 'exist_pending_idea'
const IDEA_ID_KEY = 'exist_pending_idea_id'

export function savePendingIdea(idea: string): void {
  try {
    sessionStorage.setItem(KEY, idea.trim())
  } catch {
    /* ignore */
  }
}

export function loadPendingIdea(): string | null {
  try {
    return sessionStorage.getItem(KEY)
  } catch {
    return null
  }
}

export function clearPendingIdea(): void {
  try {
    sessionStorage.removeItem(KEY)
    sessionStorage.removeItem(IDEA_ID_KEY)
  } catch {
    /* ignore */
  }
}

export function consumePendingIdea(): string | null {
  const idea = loadPendingIdea()
  if (idea) clearPendingIdea()
  return idea
}

export function savePendingIdeaSourceId(ideaId: string): void {
  try {
    sessionStorage.setItem(IDEA_ID_KEY, ideaId)
  } catch {
    /* ignore */
  }
}

export function loadPendingIdeaSourceId(): string | null {
  try {
    return sessionStorage.getItem(IDEA_ID_KEY)
  } catch {
    return null
  }
}

export function consumePendingIdeaSourceId(): string | null {
  const id = loadPendingIdeaSourceId()
  if (id) {
    try {
      sessionStorage.removeItem(IDEA_ID_KEY)
    } catch {
      /* ignore */
    }
  }
  return id
}
