import type { StudioChatOutcome, StudioChatSuggestion } from '../../types/studio'
import type { InputLanguage } from '../../lib/detectLanguage'
import type { ClassifiedMessage } from './messageClassifier'

export interface ChatAgentResponse {
  content: string
  outcome: StudioChatOutcome
  suggestions?: StudioChatSuggestion[]
}

function esEn(language: InputLanguage, es: string, en: string): string {
  return language === 'es' ? es : en
}

export function emailContactResponse(msg: ClassifiedMessage): ChatAgentResponse {
  const email = msg.extractedEmail ?? 'email'
  return {
    outcome: 'data_detected',
    content: esEn(
      msg.language,
      `Parece que pegaste un email (${email}). ¿Querés usarlo para algo en esta app?`,
      `It looks like you pasted an email (${email}). What do you want to use it for?`,
    ),
    suggestions: [
      {
        id: 'email-test-user',
        label: esEn(msg.language, 'Agregar como usuario de prueba', 'Add as test user'),
        command: esEn(msg.language, `agregá ${email} como usuario de prueba`, `add ${email} as test user`),
      },
      {
        id: 'email-waitlist',
        label: esEn(msg.language, 'Agregar a waitlist', 'Add to waitlist'),
        command: esEn(msg.language, `agregá ${email} a la waitlist`, `add ${email} to waitlist`),
      },
      {
        id: 'email-admin',
        label: esEn(msg.language, 'Usar como email de admin', 'Use as admin email'),
        command: esEn(msg.language, `usá ${email} como email de admin`, `use ${email} as admin email`),
      },
      {
        id: 'email-ignore',
        label: esEn(msg.language, 'Ignorar', 'Ignore'),
        command: esEn(msg.language, 'ignorar email', 'ignore email'),
      },
    ],
  }
}

export function urlDetectedResponse(msg: ClassifiedMessage): ChatAgentResponse {
  const url = msg.extractedUrl ?? 'URL'
  return {
    outcome: 'data_detected',
    content: esEn(
      msg.language,
      `Detecté un enlace (${url}). ¿Querés usarlo en el producto?`,
      `I detected a link (${url}). Do you want to use it in the product?`,
    ),
    suggestions: [
      {
        id: 'url-cta',
        label: esEn(msg.language, 'Usar en CTA principal', 'Use in primary CTA'),
        command: esEn(msg.language, `usá ${url} en el CTA`, `use ${url} in primary CTA`),
      },
      {
        id: 'url-ignore',
        label: esEn(msg.language, 'Ignorar', 'Ignore'),
        command: esEn(msg.language, 'ignorar enlace', 'ignore link'),
      },
    ],
  }
}

export function unclearRequestResponse(msg: ClassifiedMessage): ChatAgentResponse {
  if (msg.isRepeatClarification) {
    return {
      outcome: 'clarification',
      content: esEn(
        msg.language,
        'Para avanzar, elegí una acción concreta o probá uno de estos comandos:',
        'To move forward, pick a concrete action or try one of these commands:',
      ),
      suggestions: buildCommandSuggestions(msg.language),
    }
  }

  if (msg.unclearKind === 'general_improvement') {
    return {
      outcome: 'clarification',
      content: esEn(
        msg.language,
        '¿Querés que mejore el diseño, el copy, la estructura de la landing o la conversión?',
        'Do you want me to improve design, copy, landing structure, or conversion?',
      ),
      suggestions: [
        { id: 'imp-design', label: esEn(msg.language, 'Mejorar diseño', 'Improve design'), command: esEn(msg.language, 'mejorá el diseño', 'improve design') },
        { id: 'imp-copy', label: esEn(msg.language, 'Mejorar copy', 'Improve copy'), command: esEn(msg.language, 'mejorá el copy del headline', 'improve headline copy') },
        { id: 'imp-structure', label: esEn(msg.language, 'Mejorar estructura', 'Improve structure'), command: esEn(msg.language, 'generá el mvp', 'generate mvp') },
        { id: 'imp-conversion', label: esEn(msg.language, 'Mejorar conversión', 'Improve conversion'), command: esEn(msg.language, 'agregá checkout', 'add checkout') },
      ],
    }
  }

  return {
    outcome: 'clarification',
    content: esEn(
      msg.language,
      'Decime qué querés cambiar: estilo visual, colores, layout, textos o funcionalidad.',
      'Tell me what you want to change: visual style, colors, layout, copy, or functionality.',
    ),
    suggestions: [
      { id: 'chg-style', label: esEn(msg.language, 'Cambiar estilo', 'Change style'), command: esEn(msg.language, 'hacelo más premium', 'make it more premium') },
      { id: 'chg-colors', label: esEn(msg.language, 'Cambiar colores', 'Change colors'), command: esEn(msg.language, 'cambiá el botón a azul', 'change button to blue') },
      { id: 'chg-layout', label: esEn(msg.language, 'Cambiar layout', 'Change layout'), command: esEn(msg.language, 'generá el mvp', 'generate mvp') },
      { id: 'chg-copy', label: esEn(msg.language, 'Cambiar textos', 'Change copy'), command: esEn(msg.language, 'mejorá el copy', 'improve copy') },
      { id: 'chg-feature', label: esEn(msg.language, 'Agregar funcionalidad', 'Add functionality'), command: esEn(msg.language, 'agregá login', 'add login') },
    ],
  }
}

export function unsupportedResponse(msg: ClassifiedMessage): ChatAgentResponse {
  if (msg.isRepeatClarification) {
    return {
      outcome: 'unsupported',
      content: esEn(
        msg.language,
        'Todavía no interpreto eso como un cambio de build. Estas son acciones que sí puedo hacer ahora:',
        "I still don't read that as a build change. Here are actions I can do right now:",
      ),
      suggestions: buildCommandSuggestions(msg.language),
    }
  }

  return {
    outcome: 'unsupported',
    content: esEn(
      msg.language,
      'No llegué a interpretarlo solo con esa frase. Contame qué pantalla o qué cambio querés — o seguí la conversación con más detalle y lo resuelvo.',
      "I couldn't interpret that phrase alone. Tell me which screen or change you want — or continue the conversation with more detail and I'll handle it.",
    ),
    suggestions: buildCommandSuggestions(msg.language),
  }
}

export function greetingResponse(msg: ClassifiedMessage): ChatAgentResponse {
  return {
    outcome: 'info',
    content: esEn(
      msg.language,
      'Hola. Soy tu copiloto de producto — puedo armar pantallas, pulir diseño, agregar login, pagos y más. Contame qué querés lograr.',
      "Hi. I'm your product copilot — I can build screens, polish design, add login, payments, and more. Tell me what you want to achieve.",
    ),
    suggestions: buildCommandSuggestions(msg.language),
  }
}

export function plainNoteResponse(msg: ClassifiedMessage): ChatAgentResponse {
  return {
    outcome: 'clarification',
    content: esEn(
      msg.language,
      'Anotado. ¿Querés que lo use en el producto o preferís seguir con un cambio de build?',
      'Noted. Should I use this in the product, or do you want a build change?',
    ),
    suggestions: buildCommandSuggestions(msg.language),
  }
}

export function imageReferenceResponse(msg: ClassifiedMessage): ChatAgentResponse {
  return {
    outcome: 'clarification',
    content: esEn(
      msg.language,
      'Adjuntá la imagen con el botón 📷 o pegala en el chat. Describime qué querés cambiar o elegí una acción:',
      'Attach the image with the 📷 button or paste it in chat. Describe what you want to change, or pick an action:',
    ),
    suggestions: [
      { id: 'img-design', label: esEn(msg.language, 'Mejorar diseño', 'Improve design'), command: esEn(msg.language, 'mejorá el diseño', 'improve design') },
      { id: 'img-layout', label: esEn(msg.language, 'Cambiar layout', 'Change layout'), command: esEn(msg.language, 'generá el mvp', 'generate mvp') },
    ],
  }
}

export function ignoreAckResponse(language: InputLanguage): ChatAgentResponse {
  return {
    outcome: 'info',
    content: esEn(language, 'Perfecto, lo ignoro. ¿Qué querés construir ahora?', 'Got it, ignoring that. What do you want to build next?'),
    suggestions: buildCommandSuggestions(language),
  }
}

export function buildCommandSuggestions(language: InputLanguage): StudioChatSuggestion[] {
  return [
    { id: 'cmd-mvp', label: esEn(language, 'Generar MVP', 'Generate MVP'), command: esEn(language, 'haceme la app', 'generate mvp') },
    { id: 'cmd-design', label: esEn(language, 'Mejorar diseño', 'Improve design'), command: esEn(language, 'mejorá el diseño', 'improve design') },
    { id: 'cmd-auth', label: esEn(language, 'Agregar login', 'Add login'), command: esEn(language, 'agregá login', 'add login') },
    { id: 'cmd-launch', label: esEn(language, 'Qué falta para lanzar', 'Launch blockers'), command: esEn(language, 'qué falta para lanzar', "what's blocking launch") },
  ]
}

export function buildAgentResponse(msg: ClassifiedMessage): ChatAgentResponse | null {
  switch (msg.category) {
    case 'email_or_contact':
      return emailContactResponse(msg)
    case 'url':
      return urlDetectedResponse(msg)
    case 'greeting':
      return greetingResponse(msg)
    case 'unclear_request':
      return unclearRequestResponse(msg)
    case 'unsupported':
      return unsupportedResponse(msg)
    case 'plain_text_note':
      return plainNoteResponse(msg)
    case 'image_reference':
      return imageReferenceResponse(msg)
    default:
      return null
  }
}
