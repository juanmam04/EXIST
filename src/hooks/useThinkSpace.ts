import { useCallback, useMemo, useRef, useState } from 'react'
import type { ThinkMessage, ThinkMode, ThinkReadiness } from '../types/think'
import { askThinkExist } from '../services/thinkApi'
import { assessIdeaInput } from '../services/assessIdeaInput'
import { savePendingIdea } from '../lib/pendingIdea'

function isAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === 'AbortError'
}

export function useThinkSpace() {
  const [messages, setMessages] = useState<ThinkMessage[]>([])
  const [loading, setLoading] = useState(false)
  const [assessing, setAssessing] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)
  const [lastRefinedIdea, setLastRefinedIdea] = useState('')
  const [readiness, setReadiness] = useState<ThinkReadiness>('drafting')
  const abortRef = useRef<AbortController | null>(null)
  const pendingUserMsgIdRef = useRef<string | null>(null)
  const pendingInputRef = useRef<string | null>(null)

  const sendMessage = useCallback(async (input: string, mode: ThinkMode = 'improve') => {
    const trimmed = input.trim()
    if (!trimmed || loading) return null

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    pendingInputRef.current = trimmed
    setValidationError(null)
    setAssessing(true)

    try {
      const assessment = await assessIdeaInput(trimmed, controller.signal)
      if (!assessment.valid) {
        setValidationError(assessment.reason)
        pendingInputRef.current = null
        return trimmed
      }
    } catch (err) {
      if (isAbortError(err)) return trimmed
      throw err
    } finally {
      setAssessing(false)
    }

    const userMsg: ThinkMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
    }
    pendingUserMsgIdRef.current = userMsg.id
    setMessages((prev) => [...prev, userMsg])
    setLoading(true)

    try {
      const response = await askThinkExist(trimmed, mode, controller.signal)
      setLastRefinedIdea(response.refinedIdea)
      const existMsg: ThinkMessage = {
        id: crypto.randomUUID(),
        role: 'exist',
        content: response.critique,
        response,
        createdAt: new Date().toISOString(),
      }
      setMessages((prev) => [...prev, existMsg])
      pendingInputRef.current = null
      pendingUserMsgIdRef.current = null
      return null
    } catch (err) {
      if (isAbortError(err)) {
        const msgId = pendingUserMsgIdRef.current
        if (msgId) {
          setMessages((prev) => prev.filter((m) => m.id !== msgId))
        }
        const restored = pendingInputRef.current
        pendingInputRef.current = null
        pendingUserMsgIdRef.current = null
        return restored
      }
      throw err
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null
      }
      setLoading(false)
    }
  }, [loading])

  const cancelReasoning = useCallback(() => {
    if ((!loading && !assessing) || !abortRef.current) return null
    abortRef.current.abort()
    return pendingInputRef.current
  }, [loading, assessing])

  const markReady = useCallback(() => setReadiness('ready'), [])
  const markDrafting = useCallback(() => setReadiness('drafting'), [])

  const prepareBuild = useCallback(
    (idea?: string) => {
      const toSave = idea?.trim() || lastRefinedIdea
      if (toSave) savePendingIdea(toSave)
      return toSave
    },
    [lastRefinedIdea],
  )

  const clearValidationError = useCallback(() => setValidationError(null), [])

  const reset = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
    pendingInputRef.current = null
    pendingUserMsgIdRef.current = null
    setMessages([])
    setLastRefinedIdea('')
    setReadiness('drafting')
    setValidationError(null)
    setAssessing(false)
    setLoading(false)
  }, [])

  const hasMessages = messages.length > 0
  const isBusy = loading || assessing

  return useMemo(
    () => ({
      messages,
      loading,
      assessing,
      isBusy,
      validationError,
      lastRefinedIdea,
      readiness,
      hasMessages,
      sendMessage,
      cancelReasoning,
      clearValidationError,
      markReady,
      markDrafting,
      prepareBuild,
      reset,
    }),
    [
      messages,
      loading,
      assessing,
      isBusy,
      validationError,
      lastRefinedIdea,
      readiness,
      hasMessages,
      sendMessage,
      cancelReasoning,
      clearValidationError,
      markReady,
      markDrafting,
      prepareBuild,
      reset,
    ],
  )
}
