import {
  createContext,
  useCallback,
  useContext,
<<<<<<< HEAD
=======
  useEffect,
>>>>>>> 0b8b88049ffc5b797f98f54917119975fba3bf83
  useMemo,
  useState,
  type ReactNode,
} from 'react'
<<<<<<< HEAD
import type { Idea, IdeaMessage } from '../types/idea'
import type { ThinkMode, ThinkResponse } from '../types/think'
import { loadIdeas, saveIdeas } from '../lib/ideaStorage'
=======
import type { CreateIdeaInput, Idea, RefinedIdeaOutput } from '../types/idea'
import {
  archiveIdea as archiveIdeaService,
  convertIdeaToBuild as convertIdeaToBuildService,
  createIdea as createIdeaService,
  generateRefinedIdeaFromHistory as generateRefinedService,
  getIdeas as getIdeasService,
  saveRefinedVersion as saveRefinedVersionService,
  updateIdea as updateIdeaService,
} from '../services/ideaService'
import { logActivity } from '../lib/adminStorage'
>>>>>>> 0b8b88049ffc5b797f98f54917119975fba3bf83
import { useAuth } from './AuthContext'

interface IdeasContextValue {
  ideas: Idea[]
<<<<<<< HEAD
  getIdea: (id: string) => Idea | undefined
  createIdea: (rawIdea: string) => Idea | null
  appendMessage: (ideaId: string, message: IdeaMessage) => void
  updateRefinedIdea: (ideaId: string, refinedIdea: string, status?: Idea['status']) => void
  markConverted: (ideaId: string, buildId: string) => void
  deleteIdea: (ideaId: string) => void
=======
  loading: boolean
  refresh: () => void
  createIdea: (data: CreateIdeaInput) => Idea
  updateIdea: (id: string, data: Partial<Idea>) => Idea | null
  archiveIdea: (id: string) => Idea | null
  convertIdeaToBuild: (id: string, buildId: string) => Idea | null
  generateRefinedIdeaFromHistory: (id: string) => Promise<RefinedIdeaOutput | null>
  saveRefinedVersion: (id: string, refined: RefinedIdeaOutput, mode: 'replace' | 'new') => Idea
>>>>>>> 0b8b88049ffc5b797f98f54917119975fba3bf83
}

const IdeasContext = createContext<IdeasContextValue | null>(null)

<<<<<<< HEAD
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
=======
export function IdeasProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [ideas, setIdeas] = useState<Idea[]>([])
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(() => {
    setIdeas(getIdeasService(user?.id ?? null))
    setLoading(false)
  }, [user?.id])

  useEffect(() => {
    refresh()
  }, [refresh])

  const createIdea = useCallback(
    (data: CreateIdeaInput) => {
      const idea = createIdeaService({ ...data, userId: data.userId ?? user?.id ?? null })
      logActivity({
        type: 'idea_saved',
        label: `Saved idea "${idea.title}"`,
        userEmail: user?.email,
      })
      refresh()
      return idea
    },
    [refresh, user?.id, user?.email],
  )

  const updateIdea = useCallback(
    (id: string, data: Partial<Idea>) => {
      const updated = updateIdeaService(id, data)
      refresh()
      return updated
    },
    [refresh],
  )

  const archiveIdea = useCallback(
    (id: string) => {
      const updated = archiveIdeaService(id)
      refresh()
      return updated
    },
    [refresh],
  )

  const convertIdeaToBuild = useCallback(
    (id: string, buildId: string) => {
      const updated = convertIdeaToBuildService(id, buildId)
      if (updated) {
        logActivity({
          type: 'idea_converted',
          label: `Idea "${updated.title}" converted to Build`,
          buildName: updated.title,
        })
      }
      refresh()
      return updated
    },
    [refresh],
  )

  const generateRefinedIdeaFromHistory = useCallback(async (id: string) => {
    return generateRefinedService(id)
  }, [])

  const saveRefinedVersion = useCallback(
    (id: string, refined: RefinedIdeaOutput, mode: 'replace' | 'new') => {
      const result = saveRefinedVersionService(id, refined, mode)
      refresh()
      return result
    },
    [refresh],
>>>>>>> 0b8b88049ffc5b797f98f54917119975fba3bf83
  )

  const value = useMemo(
    () => ({
      ideas,
<<<<<<< HEAD
      getIdea,
      createIdea,
      appendMessage,
      updateRefinedIdea,
      markConverted,
      deleteIdea,
    }),
    [ideas, getIdea, createIdea, appendMessage, updateRefinedIdea, markConverted, deleteIdea],
=======
      loading,
      refresh,
      createIdea,
      updateIdea,
      archiveIdea,
      convertIdeaToBuild,
      generateRefinedIdeaFromHistory,
      saveRefinedVersion,
    }),
    [
      ideas,
      loading,
      refresh,
      createIdea,
      updateIdea,
      archiveIdea,
      convertIdeaToBuild,
      generateRefinedIdeaFromHistory,
      saveRefinedVersion,
    ],
>>>>>>> 0b8b88049ffc5b797f98f54917119975fba3bf83
  )

  return <IdeasContext.Provider value={value}>{children}</IdeasContext.Provider>
}

<<<<<<< HEAD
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
=======
export function useIdeasContext() {
  const ctx = useContext(IdeasContext)
  if (!ctx) throw new Error('useIdeasContext must be used within IdeasProvider')
  return ctx
}
>>>>>>> 0b8b88049ffc5b797f98f54917119975fba3bf83
