import type { IdeaValidationResult } from './validateIdeaInput'

/**
 * Think chat — sin restricciones de "idea concreta".
 * Solo bloquea mensaje vacío o puro símbolo sin letras/números.
 */
export function assessThinkChatInput(input: string): IdeaValidationResult {
  const trimmed = input.trim()
  if (!trimmed) {
    return { valid: false, reason: 'Escribí algo para empezar.' }
  }

  if (!/[\p{L}\p{N}]/u.test(trimmed)) {
    return { valid: false, reason: 'Escribí algo para empezar.' }
  }

  return { valid: true }
}
