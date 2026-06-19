export function normalizeCommand(command: string): string {
  return command
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
}

/** Broad redesign / "improve everything" — use single-pass batch agent. */
export function isLargeScopeRequest(command: string): boolean {
  const c = normalizeCommand(command)
  if (/\b(todo|toda|todos|todas|whole|entire|everything|completo|completa|redesign|rediseno|rehacer|overhaul)\b/.test(c)) {
    return /\b(diseño|design|ui|visual|interfaz|interface|app|producto|look|profesional|premium|pantalla|page)\b/.test(
      c,
    )
  }
  if (/\b(mejorar|mejora|improve|pulir|polish)\b.*\b(todo|toda|all|everything|app|producto)\b/.test(c)) {
    return true
  }
  return (
    /\b(agreg|añad|add|falte|falta|missing|complet)\b/.test(c) &&
    /\b(diseño|design|app|ui|todo|pantalla|page|profesional)\b/.test(c)
  )
}

export function isStudioChatQuestion(command: string): boolean {
  const c = normalizeCommand(command)
  if (/\b(crea|creá|genera|agrega|agregá|hace|hacé|cambia|cambiá|build|fix|implement|mejorá|mejora|add|make)\b/.test(c)) {
    return false
  }
  return /\b(qu[eé]\s*opinas|what do you think|como lo ves|cómo lo ves|tu opini[oó]n|te parece|review|feedback|analiz|evalu|qu[eé]\s*falta|que falta|what'?s missing|worth it|tiene sentido)\b/.test(
    c,
  )
}
