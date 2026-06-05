const KEY = 'exist_pending_idea'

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
  } catch {
    /* ignore */
  }
}

export function consumePendingIdea(): string | null {
  const idea = loadPendingIdea()
  if (idea) clearPendingIdea()
  return idea
}
