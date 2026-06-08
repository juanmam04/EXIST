import { useCallback, useMemo, useState } from 'react'
import type { ThinkMessage, ThinkMode } from '../types/think'
import { askThinkExist } from '../services/thinkApi'
import { savePendingIdea } from '../lib/pendingIdea'

export function useThinkSpace() {
  const [messages, setMessages] = useState<ThinkMessage[]>([])
  const [loading, setLoading] = useState(false)
  const [lastRefinedIdea, setLastRefinedIdea] = useState('')

  const sendMessage = useCallback(async (input: string, mode: ThinkMode = 'improve') => {
    const trimmed = input.trim()
    if (!trimmed || loading) return

    const userMsg: ThinkMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
    }
    setMessages((prev) => [...prev, userMsg])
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
      setMessages((prev) => [...prev, existMsg])
    } finally {
      setLoading(false)
    }
  }, [loading])

  const prepareBuild = useCallback((idea?: string) => {
    const toSave = idea?.trim() || lastRefinedIdea
    if (toSave) savePendingIdea(toSave)
    return toSave
  }, [lastRefinedIdea])

  const reset = useCallback(() => {
    setMessages([])
    setLastRefinedIdea('')
  }, [])

  return useMemo(
    () => ({ messages, loading, lastRefinedIdea, sendMessage, prepareBuild, reset }),
    [messages, loading, lastRefinedIdea, sendMessage, prepareBuild, reset],
  )
}
