import { quickValidateIdeaInput, type IdeaValidationResult } from './validateIdeaInput'

/** Think chat — solo bloquea basura; los mensajes vagos son válidos para empezar a debatir */
export function assessThinkChatInput(input: string): IdeaValidationResult {
  return quickValidateIdeaInput(input)
}
