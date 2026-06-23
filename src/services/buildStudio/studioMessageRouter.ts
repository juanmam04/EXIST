import type { StudioMessage } from '../../types/studio'
import { classifyMessage, type ClassifiedMessage } from './messageClassifier'

export type { ClassifiedMessage }
import {
  buildAgentResponse,
  greetingResponse,
  ignoreAckResponse,
  type ChatAgentResponse,
} from './chatResponses'
import type { StudioChatOutcome } from '../../types/studio'

function norm(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
}

const BUILD_HINT_RE =
  /\b(mejor|mejora|mejorar|hace|hacé|hacela|hacelo|haceme|crea|creá|genera|generá|agrega|agregá|añade|añadí|add|cambia|cambiá|build|make|fix|arregl|responsive|mobile|celular|pagina|página|pantalla|diseño|diseno|login|auth|mvp|landing|hero|boton|botón|profesional|premium|agregar|construi|construí|implement|quita|elimina|borra|bug|error|git|push|deploy|redesign|rediseno|todo el|toda la|todos los|todas las|whole|entire|falte|falta agregar|app|aplicacion|aplicación|mierda|asco|horrible|pesimo|pésimo|feo|fea|malisimo|malísimo)\b/

/** Product questions — chat with LLM, no code agent. */
export function isStudioChatQuestion(raw: string): boolean {
  const c = norm(raw)
  if (BUILD_HINT_RE.test(c) && !/\b(qu[eé]\s*opinas|what do you think|como lo ves|cómo lo ves|tu opini[oó]n|te parece)\b/.test(c)) {
    return false
  }
  return /\b(qu[eé]\s*opinas|what do you think|como lo ves|cómo lo ves|tu opini[oó]n|te parece|review|feedback|analiz|evalu|qu[eé]\s*falta|que falta|what'?s missing|tiene sentido|worth it)\b/.test(
    c,
  )
}

/** Saludos y mensajes cortos — nunca invocar el agente de código. */
export function isInstantChatMessage(raw: string): boolean {
  const c = norm(raw).replace(/[!?.¡¿]+/g, ' ').replace(/\s+/g, ' ').trim()
  if (!c) return true
  if (BUILD_HINT_RE.test(c)) return false
  if (
    /^(hola|hey|hi|hello|buenas|saludos|howdy|que tal|hola que tal)$/.test(c)
  ) {
    return true
  }
  const words = c.split(/\s+/).filter(Boolean)
  if (words.length <= 2) return true
  return false
}

/** Pedidos que merecen agente con herramientas (editar archivos). */
export function looksLikeBuildRequest(raw: string): boolean {
  if (isInstantChatMessage(raw)) return false
  const c = norm(raw)
  return BUILD_HINT_RE.test(c) && c.length >= 6
}

export function instantChatResponse(raw: string, lang: 'es' | 'en'): ChatAgentResponse {
  const classified = classifyMessage(raw, [])
  if (classified.category === 'greeting') return greetingResponse(classified)
  const built = buildAgentResponse(classified)
  if (built) return built
  const c = norm(raw)
  if (
    /\b(porque|por qué|why)\b/.test(c) &&
    /\b(respondes|contestas|repites|mismo|igual)\b/.test(c)
  ) {
    return {
      outcome: 'clarification',
      content:
        lang === 'es'
          ? 'Tenés razón — repetí la misma respuesta en vez de arreglar. Si el login sigue sin estilos, decime "arreglá el login" o mandá la captura de nuevo.'
          : "You're right — I repeated myself instead of fixing it. If login still has no styles, say \"fix the login\" or send the screenshot again.",
      suggestions: [
        {
          id: 'fix-login',
          label: lang === 'es' ? 'Arreglar login' : 'Fix login',
          command: lang === 'es' ? 'arreglá el diseño premium del login' : 'fix premium login design',
        },
        {
          id: 'improve',
          label: lang === 'es' ? 'Mejorar diseño' : 'Improve design',
          command: lang === 'es' ? 'mejorá el diseño' : 'improve design',
        },
      ],
    }
  }
  return greetingResponse({ ...classified, category: 'greeting' })
}

/** Categories that should invoke the coding agent (tools + file edits). */
const BUILD_AGENT_CATEGORIES = new Set<ClassifiedMessage['category']>([
  'build_command',
  'small_ui_change',
  'feature_request',
  'infrastructure_request',
  'bug_report',
])

export function classifyStudioInput(raw: string, recentMessages: StudioMessage[] = []): ClassifiedMessage {
  return classifyMessage(raw, recentMessages)
}

export function shouldInvokeBuildAgent(classified: ClassifiedMessage): boolean {
  return BUILD_AGENT_CATEGORIES.has(classified.category)
}

export function isLaunchReadOnlyQuery(classified: ClassifiedMessage): boolean {
  return (
    classified.category === 'launch_question' ||
    classified.intent === 'blocking_launch' ||
    classified.intent === 'prepare_launch'
  )
}

export function resolveConversationalResponse(
  classified: ClassifiedMessage,
  options?: { ignoreCommand?: boolean; language?: 'es' | 'en' },
): ChatAgentResponse | null {
  if (options?.ignoreCommand) {
    const lang = options.language ?? (classified.language === 'es' ? 'es' : 'en')
    return ignoreAckResponse(lang)
  }
  if (shouldInvokeBuildAgent(classified) || isLaunchReadOnlyQuery(classified)) {
    return null
  }
  return buildAgentResponse(classified)
}

export function conversationalOutcomeToEngine(
  response: ChatAgentResponse,
): 'clarification' | 'data_detected' | 'info' | 'unsupported' {
  switch (response.outcome) {
    case 'clarification':
      return 'clarification'
    case 'data_detected':
      return 'data_detected'
    case 'unsupported':
      return 'unsupported'
    default:
      return 'info'
  }
}

export function outcomeToMessageTypeFromChat(outcome: StudioChatOutcome | string): StudioMessage['messageType'] {
  switch (outcome) {
    case 'clarification':
    case 'data_detected':
    case 'info':
    case 'unsupported':
      return 'assistant_clarification'
    default:
      return 'assistant_clarification'
  }
}
