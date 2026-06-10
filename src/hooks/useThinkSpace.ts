import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ThinkMessage, ThinkMode } from '../types/think'
import type { Idea } from '../types/idea'
import { askThinkExist, ThinkError } from '../services/thinkApi'
import { savePendingIdea } from '../lib/pendingIdea'
import {
  buildExistMessage,
  ideaHistoryForApi,
  useIdeas,
} from '../context/IdeasContext'
import { useAuth } from '../context/AuthContext'

export function useThinkSpace(ideaId?: string) {
  const { user, isAuthenticated } = useAuth()
  const { getIdea, createIdea, appendMessage, updateRefinedIdea } = useIdeas()

  const linkedIdea = ideaId ? getIdea(ideaId) : undefined

  const [localIdeaId, setLocalIdeaId] = useState<string | undefined>(ideaId)
  const [messages, setMessages] = useState<ThinkMessage[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastRefinedIdea, setLastRefinedIdea] = useState('')

  const activeIdea = localIdeaId ? getIdea(localIdeaId) : linkedIdea

  useEffect(() => {
    if (ideaId) setLocalIdeaId(ideaId)
  }, [ideaId])

  useEffect(() => {
    if (activeIdea) {
      setMessages(
        activeIdea.messages.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          response: m.response,
          createdAt: m.createdAt,
        })),
      )
      setLastRefinedIdea(activeIdea.refinedIdea)
    }
  }, [activeIdea?.id, activeIdea?.updatedAt])

  const ensureIdea = useCallback(
    (text: string): string | null => {
      if (!isAuthenticated || !user) return null
      if (localIdeaId && getIdea(localIdeaId)) return localIdeaId
      const created = createIdea(text)
      if (created) {
        setLocalIdeaId(created.id)
        return created.id
      }
      return null
    },
    [isAuthenticated, user, localIdeaId, getIdea, createIdea],
  )

  const sendMessage = useCallback(
    async (input: string, mode: ThinkMode = 'improve') => {
      const trimmed = input.trim()
      if (!trimmed || loading) return

      setError(null)
      const userMsg: ThinkMessage = {
        id: crypto.randomUUID(),
        role: 'user',
        content: trimmed,
        createdAt: new Date().toISOString(),
      }
      setMessages((prev) => [...prev, userMsg])

      const targetId = ensureIdea(trimmed)
      if (targetId) {
        appendMessage(targetId, {
          id: userMsg.id,
          role: 'user',
          content: trimmed,
          mode,
          createdAt: userMsg.createdAt,
        })
      }

      setLoading(true)
      try {
        const history = ideaHistoryForApi(
          activeIdea?.messages ?? messages.map((m) => ({
            id: m.id,
            role: m.role,
            content: m.content,
            response: m.response,
            createdAt: m.createdAt,
          })),
        )

        const response = await askThinkExist(trimmed, mode, {
          history,
          refinedIdea: lastRefinedIdea || activeIdea?.refinedIdea,
        })

        setLastRefinedIdea(response.refinedIdea)

        const existMsg = buildExistMessage(response, mode)
        const thinkMsg: ThinkMessage = {
          id: existMsg.id,
          role: 'exist',
          content: response.critique,
          response,
          createdAt: existMsg.createdAt,
        }
        setMessages((prev) => [...prev, thinkMsg])

        const id = targetId ?? ensureIdea(trimmed)
        if (id) {
          appendMessage(id, existMsg)
          updateRefinedIdea(id, response.refinedIdea, response.buildReady ? 'ready' : 'thinking')
        }
      } catch (err) {
        const msg = err instanceof ThinkError ? err.message : 'Think failed. Try again.'
        setError(msg)
      } finally {
        setLoading(false)
      }
    },
    [
      loading,
      ensureIdea,
      appendMessage,
      activeIdea,
      messages,
      lastRefinedIdea,
      updateRefinedIdea,
    ],
  )

  const prepareBuild = useCallback(
    (idea?: string) => {
      const toSave = idea?.trim() || lastRefinedIdea || activeIdea?.refinedIdea || ''
      if (toSave) savePendingIdea(toSave)
      return { text: toSave, ideaId: localIdeaId ?? activeIdea?.id }
    },
    [lastRefinedIdea, activeIdea, localIdeaId],
  )

  const reset = useCallback(() => {
    setMessages([])
    setLastRefinedIdea('')
    setLocalIdeaId(undefined)
    setError(null)
  }, [])

  return useMemo(
    () => ({
      messages,
      loading,
      error,
      lastRefinedIdea,
      activeIdea: activeIdea as Idea | undefined,
      ideaId: localIdeaId,
      sendMessage,
      prepareBuild,
      reset,
    }),
    [messages, loading, error, lastRefinedIdea, activeIdea, localIdeaId, sendMessage, prepareBuild, reset],
  )
}
