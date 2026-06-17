import type { StudioChatThread, StudioMessage, StudioProposal, StudioState } from '../types/studio'

const MAX_THREADS = 40

function now(): string {
  return new Date().toISOString()
}

export function defaultChatTitle(locale: 'es' | 'en'): string {
  return locale === 'es' ? 'Nueva conversación' : 'New conversation'
}

export function deriveChatTitle(messages: StudioMessage[], locale: 'es' | 'en'): string {
  const firstUser = messages.find((m) => m.role === 'user')
  if (!firstUser?.content.trim()) return defaultChatTitle(locale)
  const text = firstUser.content.trim()
  if (text.length <= 42) return text
  return `${text.slice(0, 42)}…`
}

export function createEmptyChatThread(locale: 'es' | 'en'): StudioChatThread {
  const at = now()
  return {
    id: crypto.randomUUID(),
    title: defaultChatTitle(locale),
    messages: [],
    autoTitle: true,
    createdAt: at,
    updatedAt: at,
  }
}

export function createThreadFromLegacy(
  messages: StudioMessage[],
  pendingProposal?: StudioProposal,
  locale: 'es' | 'en' = 'en',
): StudioChatThread {
  const at = messages[0]?.createdAt ?? now()
  return {
    id: crypto.randomUUID(),
    title: messages.length ? deriveChatTitle(messages, locale) : defaultChatTitle(locale),
    messages,
    pendingProposal,
    autoTitle: !messages.length,
    createdAt: at,
    updatedAt: messages[messages.length - 1]?.createdAt ?? at,
  }
}

function refreshThreadTitle(thread: StudioChatThread, locale: 'es' | 'en'): StudioChatThread {
  if (!thread.autoTitle || !thread.messages.length) return thread
  return {
    ...thread,
    title: deriveChatTitle(thread.messages, locale),
    autoTitle: false,
  }
}

function saveActiveThread(state: StudioState, locale: 'es' | 'en'): StudioChatThread[] {
  return (state.chatThreads ?? []).map((t) =>
    t.id === state.activeChatId
      ? refreshThreadTitle(
          {
            ...t,
            messages: state.messages,
            pendingProposal: state.pendingProposal,
            updatedAt: now(),
          },
          locale,
        )
      : t,
  )
}

export function normalizeStudioChats(state: StudioState, locale: 'es' | 'en' = 'en'): StudioState {
  let threads = state.chatThreads
  let activeId = state.activeChatId

  if (!threads?.length) {
    const legacy = createThreadFromLegacy(state.messages ?? [], state.pendingProposal, locale)
    threads = [legacy]
    activeId = legacy.id
  }

  if (!activeId || !threads.some((t) => t.id === activeId)) {
    activeId = threads[0].id
  }

  threads = threads.map((t) =>
    t.id === activeId
      ? refreshThreadTitle(
          {
            ...t,
            messages: state.messages,
            pendingProposal: state.pendingProposal,
            updatedAt: t.messages.length !== state.messages.length ? now() : t.updatedAt,
          },
          locale,
        )
      : t,
  )

  const active = threads.find((t) => t.id === activeId) ?? threads[0]

  return {
    ...state,
    chatThreads: threads,
    activeChatId: active.id,
    messages: active.messages,
    pendingProposal: active.pendingProposal,
  }
}

export function switchStudioChat(state: StudioState, chatId: string, locale: 'es' | 'en'): StudioState {
  const saved = saveActiveThread(state, locale)
  const target = saved.find((t) => t.id === chatId)
  if (!target) return state
  return {
    ...state,
    chatThreads: saved,
    activeChatId: chatId,
    messages: target.messages,
    pendingProposal: target.pendingProposal,
    status: 'ready',
  }
}

export function newStudioChat(state: StudioState, locale: 'es' | 'en'): StudioState {
  const saved = saveActiveThread(state, locale)
  const thread = createEmptyChatThread(locale)
  return {
    ...state,
    chatThreads: [thread, ...saved].slice(0, MAX_THREADS),
    activeChatId: thread.id,
    messages: [],
    pendingProposal: undefined,
    status: 'ready',
  }
}

export function deleteStudioChat(state: StudioState, chatId: string, locale: 'es' | 'en'): StudioState {
  if ((state.chatThreads?.length ?? 0) <= 1) {
    return newStudioChat(state, locale)
  }

  const saved = saveActiveThread(state, locale)
  const remaining = saved.filter((t) => t.id !== chatId)
  if (remaining.length === saved.length) return state

  const nextActive = state.activeChatId === chatId ? remaining[0] : remaining.find((t) => t.id === state.activeChatId) ?? remaining[0]

  return {
    ...state,
    chatThreads: remaining,
    activeChatId: nextActive.id,
    messages: nextActive.messages,
    pendingProposal: nextActive.pendingProposal,
    status: 'ready',
  }
}

export function chatThreadPreview(thread: StudioChatThread, locale: 'es' | 'en'): string {
  const last = [...thread.messages].reverse().find((m) => m.content.trim())
  if (last) return last.content.trim().slice(0, 60)
  return locale === 'es' ? 'Sin mensajes todavía' : 'No messages yet'
}
