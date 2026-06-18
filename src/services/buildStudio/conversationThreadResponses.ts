import type { StudioChatSuggestion, StudioMessage, StudioVersion } from '../../types/studio'
import { findLastAppliedMessage, findLastAppliedVersion, findLastUserCommand } from '../../lib/conversationThread'
import { summarizeLastChange } from './appliedResponse'

export function buildChallengeLastApplyResponse(input: {
  buildName: string
  messages: StudioMessage[]
  versions: StudioVersion[]
  lang: 'es' | 'en'
}): { content: string; suggestions: StudioChatSuggestion[] } {
  const { buildName, messages, versions, lang } = input
  const lastExist = [...messages]
    .reverse()
    .find(
      (m) =>
        m.role === 'exist' &&
        (m.outcome === 'applied' || m.outcome === 'failed_to_apply'),
    )

  const lastCommand = findLastUserCommand(messages)

  if (!lastExist) {
    return {
      content:
        lang === 'es'
          ? 'Todavía no apliqué un cambio en esta conversación. Si querés que trabaje en algo, decime qué pantalla o qué parte mejorar.'
          : "I haven't applied a change in this conversation yet. Tell me which screen or part you want me to work on.",
      suggestions: defaultFollowUpSuggestions(lang, lastCommand),
    }
  }

  if (lastExist.outcome === 'failed_to_apply') {
    return {
      content:
        lang === 'es'
          ? 'Tenés razón — en el último intento no hubo un cambio verificable en archivos ni en la preview. No voy a inventar que salió bien. ¿Querés que lo reintente de forma más fuerte?'
          : "You're right — the last attempt had no verifiable change in files or preview. I won't pretend it worked. Want me to retry with a stronger pass?",
      suggestions: [
        ...(lastCommand
          ? [
              {
                id: 'retry',
                label: lang === 'es' ? 'Reintentar' : 'Retry',
                command: lastCommand,
              },
            ]
          : []),
        {
          id: 'premium',
          label: lang === 'es' ? 'Hacelo más notorio' : 'Make it more obvious',
          command: lang === 'es' ? 'hacelo más notorio y premium' : 'make it more obvious and premium',
        },
      ],
    }
  }

  const lastVersion = findLastAppliedVersion(messages, versions)
  const summary = summarizeLastChange(buildName, lastExist.result, lastVersion?.number, lang)
  const intro =
    lang === 'es'
      ? 'Entiendo — venís del último cambio que hice.'
      : 'Got it — you are referring to the last change I made.'

  const content = [
    intro,
    '',
    summary,
    '',
    lang === 'es'
      ? 'Si no lo ves en la preview, refrescá la vista. Si querés que el cambio se note más, decímelo y lo llevo más lejos sobre la misma página.'
      : "If you don't see it in the preview, refresh the view. If you want the change to be more obvious, say so and I'll push further on the same page.",
  ].join('\n')

  return {
    content,
    suggestions: [
      {
        id: 'more-obvious',
        label: lang === 'es' ? 'Más notorio' : 'More obvious',
        command: lang === 'es' ? 'hacelo más notorio y premium' : 'make it more obvious and premium',
      },
      {
        id: 'more-premium',
        label: lang === 'es' ? 'Más premium' : 'More premium',
        command: lang === 'es' ? 'más premium' : 'more premium',
      },
      ...(lastCommand
        ? [
            {
              id: 'retry',
              label: lang === 'es' ? 'Reintentar pedido' : 'Retry request',
              command: lastCommand,
            },
          ]
        : []),
    ],
  }
}

function defaultFollowUpSuggestions(
  lang: 'es' | 'en',
  lastCommand?: string,
): StudioChatSuggestion[] {
  const base: StudioChatSuggestion[] = [
    {
      id: 'improve',
      label: lang === 'es' ? 'Mejorar diseño' : 'Improve design',
      command: lang === 'es' ? 'mejorá el diseño' : 'improve the design',
    },
  ]
  if (lastCommand) {
    base.unshift({
      id: 'retry',
      label: lang === 'es' ? 'Reintentar' : 'Retry',
      command: lastCommand,
    })
  }
  return base
}

export function buildSummarizeThreadResponse(input: {
  buildName: string
  messages: StudioMessage[]
  versions: StudioVersion[]
  lang: 'es' | 'en'
}): string {
  const lastApplied = findLastAppliedMessage(input.messages)
  const lastVersion = findLastAppliedVersion(input.messages, input.versions)
  return summarizeLastChange(input.buildName, lastApplied?.result, lastVersion?.number, input.lang)
}
