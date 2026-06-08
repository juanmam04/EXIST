import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ThinkMessage, ThinkMode } from '../types/think'
import type { Idea, IdeaConversationMessage } from '../types/idea'
import { askThinkExist } from '../services/thinkApi'

function toThinkMessages(history: IdeaConversationMessage[]): ThinkMessage[] {
  return history.map((m) => ({
    id: m.id,
    role: m.role,
    content: m.content,
    response: m.response,
    createdAt: m.createdAt,
  }))
}

function toConversationMessages(messages: ThinkMessage[]): IdeaConversationMessage[] {
  return messages.map((m) => ({
    id: m.id,
    role: m.role,
    content: m.content,
    response: m.response,
    createdAt: m.createdAt,
  }))
}

export function useThinker(
  idea: Idea | null,
  onUpdate: (data: Partial<Idea>) => void,
) {
  const [messages, setMessages] = useState<ThinkMessage[]>([])
  const [loading, setLoading] = useState(false)
  const [lastRefinedIdea, setLastRefinedIdea] = useState('')

  useEffect(() => {
    if (idea) {
      setMessages(toThinkMessages(idea.conversationHistory))
      setLastRefinedIdea(idea.summary ?? '')
    }
  }, [idea?.id])

  const persistMessages = useCallback(
    (next: ThinkMessage[]) => {
      onUpdate({ conversationHistory: toConversationMessages(next) })
    },
    [onUpdate],
  )

  const sendMessage = useCallback(
    async (input: string, mode: ThinkMode = 'improve') => {
      const trimmed = input.trim()
      if (!trimmed || loading) return

      const userMsg: ThinkMessage = {
        id: crypto.randomUUID(),
        role: 'user',
        content: trimmed,
        createdAt: new Date().toISOString(),
      }
      const withUser = [...messages, userMsg]
      setMessages(withUser)
      setLoading(true)

      try {
        const response = await askThinkExist(trimmed, mode)
        setLastRefinedIdea(response.refinedIdea)
        const existMsg: ThinkMessage = {
          id: crypto.randomUUID(),
          role: 'exist',
          content: response.critique,
          response,
          createdAt: new Date().toISOString(),
        }
        const next = [...withUser, existMsg]
        setMessages(next)
        persistMessages(next)
        onUpdate({
          summary: response.refinedIdea,
          assumptions: response.weakAssumptions,
          mvpSummary: response.refinedIdea,
          status: idea?.status === 'saved' ? 'exploring' : idea?.status,
        })
      } finally {
        setLoading(false)
      }
    },
    [loading, messages, persistMessages, onUpdate, idea?.status],
  )

  const applySuggestedAction = useCallback(
    (prompt: string, mode: ThinkMode = 'improve') => {
      void sendMessage(prompt, mode)
    },
    [sendMessage],
  )

  return useMemo(
    () => ({
      messages,
      loading,
      lastRefinedIdea,
      sendMessage,
      applySuggestedAction,
    }),
    [messages, loading, lastRefinedIdea, sendMessage, applySuggestedAction],
  )
}
