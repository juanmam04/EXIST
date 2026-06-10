import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Idea, IdeaMessage } from '../types/idea'
import type { ThinkMode, ThinkResponse } from '../types/think'
import { loadIdeas, saveIdeas } from '../lib/ideaStorage'
import { useAuth } from './AuthContext'

interface IdeasContextValue {
  ideas: Idea[]
  getIdea: (id: string) => Idea | undefined
  createIdea: (rawIdea: string) => Idea | null
  appendMessage: (ideaId: string, message: IdeaMessage) => void
  updateRefinedIdea: (ideaId: string, refinedIdea: string, status?: Idea['status']) => void
  markConverted: (ideaId: string, buildId: string) => void
  deleteIdea: (ideaId: string) => void
}

const IdeasContext = createContext<IdeasContextValue | null>(null)

function titleFromIdea(text: string): string {
  const line = text.trim().split('\n')[0] ?? 'Untitled idea'
  return line.length > 72 ? `${line.slice(0, 69)}…` : line
}

export function IdeasProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [allIdeas, setAllIdeas] = useState<Idea[]>(() => loadIdeas())

  const persist = useCallback((next: Idea[]) => {
    setAllIdeas(next)
    saveIdeas(next)
  }, [])

  const ideas = useMemo(
    () => (user ? allIdeas.filter((i) => i.userId === user.id) : []),
    [allIdeas, user],
  )

  const getIdea = useCallback(
    (id: string) => {
      const found = ideas.find((i) => i.id === id)
      return found
    },
    [ideas],
  )

  const createIdea = useCallback(
    (rawIdea: string): Idea | null => {
      if (!user) return null
      const trimmed = rawIdea.trim()
      if (!trimmed) return null

      const idea: Idea = {
        id: crypto.randomUUID(),
        userId: user.id,
        title: titleFromIdea(trimmed),
        rawIdea: trimmed,
        refinedIdea: trimmed,
        status: 'thinking',
        messages: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }

      persist([idea, ...allIdeas])
      return idea
    },
    [user, allIdeas, persist],
  )

  const appendMessage = useCallback(
    (ideaId: string, message: IdeaMessage) => {
      const next = allIdeas.map((i) => {
        if (i.id !== ideaId) return i
        return {
          ...i,
          messages: [...i.messages, message],
          updatedAt: new Date().toISOString(),
        }
      })
      persist(next)
    },
    [allIdeas, persist],
  )

  const updateRefinedIdea = useCallback(
    (ideaId: string, refinedIdea: string, status?: Idea['status']) => {
      const next = allIdeas.map((i) => {
        if (i.id !== ideaId) return i
        return {
          ...i,
          refinedIdea: refinedIdea.trim() || i.refinedIdea,
          status: status ?? (refinedIdea.trim() ? 'ready' : i.status),
          updatedAt: new Date().toISOString(),
        }
      })
      persist(next)
    },
    [allIdeas, persist],
  )

  const markConverted = useCallback(
    (ideaId: string, buildId: string) => {
      const next = allIdeas.map((i) => {
        if (i.id !== ideaId) return i
        return {
          ...i,
          status: 'converted' as const,
          buildId,
          updatedAt: new Date().toISOString(),
        }
      })
      persist(next)
    },
    [allIdeas, persist],
  )

  const deleteIdea = useCallback(
    (ideaId: string) => {
      persist(allIdeas.filter((i) => i.id !== ideaId))
    },
    [allIdeas, persist],
  )

  const value = useMemo(
    () => ({
      ideas,
      getIdea,
      createIdea,
      appendMessage,
      updateRefinedIdea,
      markConverted,
      deleteIdea,
    }),
    [ideas, getIdea, createIdea, appendMessage, updateRefinedIdea, markConverted, deleteIdea],
  )

  return <IdeasContext.Provider value={value}>{children}</IdeasContext.Provider>
}

export function useIdeas() {
  const ctx = useContext(IdeasContext)
  if (!ctx) throw new Error('useIdeas must be used within IdeasProvider')
  return ctx
}

export function ideaHistoryForApi(messages: IdeaMessage[]): { role: 'user' | 'assistant'; content: string }[] {
  return messages.map((m) => ({
    role: m.role === 'user' ? ('user' as const) : ('assistant' as const),
    content: m.role === 'user' ? m.content : m.response?.critique ?? m.content,
  }))
}

export function buildExistMessage(response: ThinkResponse, mode: ThinkMode): IdeaMessage {
  return {
    id: crypto.randomUUID(),
    role: 'exist',
    content: response.critique,
    mode,
    response,
    createdAt: new Date().toISOString(),
  }
}
