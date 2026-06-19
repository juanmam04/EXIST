/** Saludos / chat casual — no invocar el agente de código (Anthropic). */
export function isCasualStudioCommand(command: string): boolean {
  const c = command
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[!?.¡¿]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!c) return true
  if (
    /\b(mejor|mejora|crea|genera|agrega|add|cambia|build|fix|login|auth|mvp|app|pagina|pantalla|implement)\b/.test(
      c,
    )
  ) {
    return false
  }
  if (/^(hola|hey|hi|hello|buenas|saludos|howdy|que tal|hola que tal)$/.test(c)) {
    return true
  }
  return c.split(/\s+/).filter(Boolean).length <= 2
}

export function casualStudioReply(language: 'es' | 'en'): {
  outcome: 'info'
  message: string
  summary: string
  fileOperations: []
} {
  return {
    outcome: 'info',
    message:
      language === 'es'
        ? '¡Hola! Estoy en Build Studio. Decime qué querés cambiar en tu app — por ejemplo: "mejorá el landing" o "agregá login".'
        : 'Hi! I\'m in Build Studio. Tell me what you want to change in your app — e.g. "improve the landing" or "add login".',
    summary: language === 'es' ? 'Saludo' : 'Greeting',
    fileOperations: [],
  }
}
