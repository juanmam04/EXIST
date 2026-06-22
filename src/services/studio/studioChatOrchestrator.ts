import type { StudioMessage } from '../../types/studio'
import type { ClassifiedMessage } from '../buildStudio/messageClassifier'
import {
  isLaunchReadOnlyQuery,
  looksLikeBuildRequest,
  shouldInvokeBuildAgent,
} from '../buildStudio/studioMessageRouter'
import { isConfirmApplyCommand, findLastUserCommand } from '../../lib/conversationThread'
import {
  isUnstyledDesignComplaint,
  mentionsLoginScreen,
  shouldFixStylesNow,
} from '../../lib/studioChatImages'

function norm(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
}

export function conversationHasStyleOrLoginIssue(messages: StudioMessage[]): boolean {
  if (
    messages
      .slice(-12)
      .some((m) => m.role === 'user' && (isUnstyledDesignComplaint(m.content) || mentionsLoginScreen(m.content)))
  ) {
    return true
  }
  return messages.slice(-4).some(
    (m) =>
      m.role === 'exist' &&
      /\b(login|estilos?|css|html|diseño|design|boton|botón|input|sin\s+estilo)\b/i.test(m.content),
  )
}

/** User is telling the assistant to apply in files, not dump code in chat. */
export function isDemandInCodeApply(command: string, messages: StudioMessage[] = []): boolean {
  const c = norm(command)
  if (
    /\b(no\s+me\s+des|no\s+me\s+d[ée]s|don't\s+give\s+me)\b.*\b(codigo|código|code)\b/.test(c) ||
    /\b(hace|hacé|haz)\s+(el\s+)?cambio\b/.test(c) ||
    /\b(aplic[aá]|apply)\b.*\b(ahora|ya|codigo|código|code|archivos?|files?)\b/.test(c) ||
    /\b(en\s+el\s+codigo|in\s+(the\s+)?code)\b/.test(c)
  ) {
    return true
  }
  if (
    conversationHasStyleOrLoginIssue(messages) &&
    /\b(cambio|cambios|codigo|código|aplic|fix|hace|hacé)\b/.test(c)
  ) {
    return true
  }
  return false
}

function assistantOfferedBuild(content: string): boolean {
  return (
    /\?(lo hago|quieres|querés|shall i|want me to|aplico|apply)/i.test(content) ||
    /\b(voy a|i will|i'll|dejame|déjame|let me)\s+(reescrib|arregl|aplic|fix|rewrite|apply|hacer)/i.test(content) ||
    /\b(reescribir|arreglar|aplicar)\s+(el\s+)?login/i.test(content)
  )
}

export function isFollowUpBuildConfirmation(command: string, messages: StudioMessage[]): boolean {
  if (!isConfirmApplyCommand(command)) return false
  const lastExist = [...messages].reverse().find((m) => m.role === 'exist')
  const lastUser = findLastUserCommand(messages)
  if (!lastExist && !lastUser) return false
  if (lastExist?.content.includes('```')) return true
  if (lastExist && assistantOfferedBuild(lastExist.content)) return true
  if (lastExist && /\b(login|estilos?|css|html|diseño|design|boton|botón|input)\b/i.test(lastExist.content)) {
    return true
  }
  if (lastUser && (isUnstyledDesignComplaint(lastUser) || looksLikeBuildRequest(lastUser))) return true
  return false
}

export function isImplicitBuildConfirmation(command: string, messages: StudioMessage[]): boolean {
  if (isDemandInCodeApply(command, messages)) return true
  return isFollowUpBuildConfirmation(command, messages)
}

export function resolveImplicitBuildCommand(
  command: string,
  messages: StudioMessage[],
  previewRoute: string,
  lang: 'es' | 'en',
): string | null {
  if (!isImplicitBuildConfirmation(command, messages)) return null

  const lastExist = [...messages].reverse().find((m) => m.role === 'exist' && m.status === 'completed')
  const lastUser = findLastUserCommand(messages)

  const loginContext =
    previewRoute === 'login' ||
    conversationHasStyleOrLoginIssue(messages) ||
    Boolean(lastExist?.content.match(/\blogin\b/i)) ||
    Boolean(lastUser?.match(/\b(login|estilos?|css|html|boton|botón|input)\b/i))

  if (loginContext) {
    return lang === 'es'
      ? 'arreglá src/pages/Login.tsx y src/styles.css con diseño premium — className en todos los elementos, sin HTML crudo'
      : 'fix src/pages/Login.tsx and src/styles.css with premium design — className on all elements, no raw HTML'
  }

  if (lastUser && !isConfirmApplyCommand(lastUser) && !isDemandInCodeApply(lastUser, messages)) {
    return lang === 'es'
      ? `${lastUser} — aplicá los cambios en el código ahora`
      : `${lastUser} — apply the changes in code now`
  }

  return lang === 'es'
    ? 'aplicá en los archivos del proyecto los cambios que pedimos'
    : 'apply in project files the changes we discussed'
}

export function resolveConfirmationBuildCommand(
  command: string,
  messages: StudioMessage[],
  previewRoute: string,
  lang: 'es' | 'en',
): string | null {
  return resolveImplicitBuildCommand(command, messages, previewRoute, lang)
}

export function shouldRunStudioCodePipeline(
  command: string,
  classified: ClassifiedMessage,
  messages: StudioMessage[],
  previewRoute: string,
  hasImages: boolean,
): boolean {
  if (isImplicitBuildConfirmation(command, messages)) return true
  if (shouldFixStylesNow(command, messages, previewRoute)) return true
  if (isUnstyledDesignComplaint(command)) return true
  if (conversationHasStyleOrLoginIssue(messages) && isDemandInCodeApply(command, messages)) return true
  if (hasImages) return true
  if (shouldInvokeBuildAgent(classified)) return true
  if (looksLikeBuildRequest(command)) return true
  if (isLaunchReadOnlyQuery(classified)) return true
  return false
}

export function studioThinkingLabel(lang: 'es' | 'en'): string {
  return lang === 'es' ? 'Pensando…' : 'Thinking…'
}

export function studioApplyingLabel(lang: 'es' | 'en'): string {
  return lang === 'es' ? 'Aplicando cambios en el código…' : 'Applying changes to the code…'
}
