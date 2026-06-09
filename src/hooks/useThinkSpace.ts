import { useCallback, useMemo, useRef, useState } from 'react'
import type { ThinkIdeaDraft, ThinkMessage, ThinkMode, ThinkReadiness } from '../types/think'
import { EMPTY_IDEA_DRAFT } from '../lib/synthesizeThinkIdea'
import { askThinkExist } from '../services/thinkApi'
import { assessThinkChatInput } from '../lib/assessThinkChatInput'
import { savePendingIdea } from '../lib/pendingIdea'

function isAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === 'AbortError'
}

export function useThinkSpace() {
  const [messages, setMessages] = useState<ThinkMessage[]>([])
  const [loading, setLoading] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)
  const [lastRefinedIdea, setLastRefinedIdea] = useState('')
  const [ideaDraft, setIdeaDraft] = useState<ThinkIdeaDraft>(EMPTY_IDEA_DRAFT)
  const [buildReady, setBuildReady] = useState(false)
  const [readiness, setReadiness] = useState<ThinkReadiness>('drafting')
  const abortRef = useRef<AbortController | null>(null)
  const pendingUserMsgIdRef = useRef<string | null>(null)
  const pendingInputRef = useRef<string | null>(null)

  const sendMessage = useCallback(async (input: string, mode: ThinkMode = 'improve') => {
    const trimmed = input.trim()
    if (!trimmed || loading) return null

    const assessment = assessThinkChatInput(trimmed)
    if (!assessment.valid) {
      setValidationError(assessment.reason)
      return trimmed
    }

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    pendingInputRef.current = trimmed
    setValidationError(null)

    const userMsg: ThinkMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
    }
    pendingUserMsgIdRef.current = userMsg.id

    let historyBefore: ThinkMessage[] = []
    setMessages((prev) => {
      historyBefore = prev
      return [...prev, userMsg]
    })

    setLoading(true)
    try {
      const response = await askThinkExist(trimmed, mode, controller.signal, historyBefore)
      setLastRefinedIdea(response.refinedIdea || '')
      setIdeaDraft(response.ideaDraft ?? EMPTY_IDEA_DRAFT)
      setBuildReady(response.buildReady)
      if (response.buildReady) setReadiness('ready')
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
    if (!loading || !abortRef.current) return null
    abortRef.current.abort()
    return pendingInputRef.current
  }, [loading])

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
    setIdeaDraft(EMPTY_IDEA_DRAFT)
    setBuildReady(false)
    setReadiness('drafting')
    setValidationError(null)
    setLoading(false)
  }, [])

  const hasMessages = messages.length > 0

  return useMemo(
    () => ({
      messages,
      loading,
      assessing: false,
      isBusy: loading,
      validationError,
      lastRefinedIdea,
      ideaDraft,
      buildReady,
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
      validationError,
      lastRefinedIdea,
      ideaDraft,
      buildReady,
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
