import type { IdeaValidationResult } from './validateIdeaInput'
import i18n from '../i18n/index'

/**
 * Think chat — sin restricciones de "idea concreta".
 * Solo bloquea mensaje vacío o puro símbolo sin letras/números.
 */
export function assessThinkChatInput(input: string): IdeaValidationResult {
  const trimmed = input.trim()
  if (!trimmed) {
    return { valid: false, reason: i18n.t('errors.thinkInputRequired') }
  }

  if (!/[\p{L}\p{N}]/u.test(trimmed)) {
    return { valid: false, reason: i18n.t('errors.thinkInputRequired') }
  }

  return { valid: true }
}
