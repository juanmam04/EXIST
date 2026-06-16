import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { CreateIdeaInput, Idea, IdeaConversationMessage, RefinedIdeaOutput } from '../types/idea'
import type { ThinkIdeaDraft, ThinkResponse } from '../types/think'
import {
  archiveIdea as archiveIdeaService,
  appendConversationMessages as appendMessagesService,
  convertIdeaToBuild as convertIdeaToBuildService,
  createIdea as createIdeaService,
  generateRefinedIdeaFromHistory as generateRefinedService,
  getIdeaById,
  getIdeas as getIdeasService,
  saveRefinedVersion as saveRefinedVersionService,
  syncIdeaFromThink as syncIdeaFromThinkService,
  updateIdea as updateIdeaService,
} from '../services/ideaService'
import { logActivity } from '../lib/adminStorage'
import { useAuth } from './AuthContext'

interface IdeasContextValue {
  ideas: Idea[]
  loading: boolean
  refresh: () => void
  getIdea: (id: string) => Idea | undefined
  createIdea: (data: CreateIdeaInput) => Idea
  updateIdea: (id: string, data: Partial<Idea>) => Idea | null
  archiveIdea: (id: string) => Idea | null
  convertIdeaToBuild: (id: string, buildId: string) => Idea | null
  appendConversationMessages: (
    id: string,
    userMsg: IdeaConversationMessage,
    existMsg: IdeaConversationMessage,
    meta?: { refinedIdea?: string; ideaDraft?: ThinkIdeaDraft; response?: ThinkResponse },
  ) => Idea | null
  syncIdeaFromThink: (
    id: string,
    messages: IdeaConversationMessage[],
    meta: { refinedIdea: string; ideaDraft?: ThinkIdeaDraft; buildReady: boolean },
  ) => Idea | null
  generateRefinedIdeaFromHistory: (id: string) => Promise<RefinedIdeaOutput | null>
  saveRefinedVersion: (id: string, refined: RefinedIdeaOutput, mode: 'replace' | 'new') => Idea
}

const IdeasContext = createContext<IdeasContextValue | null>(null)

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

  const getIdea = useCallback(
    (id: string) => ideas.find((i) => i.id === id) ?? getIdeaById(id) ?? undefined,
    [ideas],
  )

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

  const appendConversationMessages = useCallback(
    (
      id: string,
      userMsg: IdeaConversationMessage,
      existMsg: IdeaConversationMessage,
      meta?: { refinedIdea?: string; ideaDraft?: ThinkIdeaDraft; response?: ThinkResponse },
    ) => {
      const updated = appendMessagesService(id, userMsg, existMsg, meta)
      refresh()
      return updated
    },
    [refresh],
  )

  const syncIdeaFromThink = useCallback(
    (
      id: string,
      messages: IdeaConversationMessage[],
      meta: { refinedIdea: string; ideaDraft?: ThinkIdeaDraft; buildReady: boolean },
    ) => {
      const updated = syncIdeaFromThinkService(id, messages, meta)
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
  )

  const value = useMemo(
    () => ({
      ideas,
      loading,
      refresh,
      getIdea,
      createIdea,
      updateIdea,
      archiveIdea,
      convertIdeaToBuild,
      appendConversationMessages,
      syncIdeaFromThink,
      generateRefinedIdeaFromHistory,
      saveRefinedVersion,
    }),
    [
      ideas,
      loading,
      refresh,
      getIdea,
      createIdea,
      updateIdea,
      archiveIdea,
      convertIdeaToBuild,
      appendConversationMessages,
      syncIdeaFromThink,
      generateRefinedIdeaFromHistory,
      saveRefinedVersion,
    ],
  )

  return <IdeasContext.Provider value={value}>{children}</IdeasContext.Provider>
}

export function useIdeasContext() {
  const ctx = useContext(IdeasContext)
  if (!ctx) throw new Error('useIdeasContext must be used within IdeasProvider')
  return ctx
}
