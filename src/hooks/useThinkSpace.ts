import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ThinkIdeaDraft, ThinkMessage, ThinkMode, ThinkReadiness } from '../types/think'
import { EMPTY_IDEA_DRAFT } from '../lib/synthesizeThinkIdea'
import {
  clearThinkSession,
  loadThinkSession,
  saveThinkSession,
} from '../lib/thinkSessionStorage'
import { askThinkExist } from '../services/thinkApi'
import { assessThinkChatInput } from '../lib/assessThinkChatInput'
import { savePendingIdea } from '../lib/pendingIdea'

function isAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === 'AbortError'
}

function initialFromStorage() {
  const saved = loadThinkSession()
  if (!saved) {
    return {
      messages: [] as ThinkMessage[],
      lastRefinedIdea: '',
      ideaDraft: EMPTY_IDEA_DRAFT,
      buildReady: false,
      betterAngle: '',
      weakAssumptions: [] as string[],
      readiness: 'drafting' as ThinkReadiness,
      restored: false,
    }
  }
  return {
    messages: saved.messages,
    lastRefinedIdea: saved.lastRefinedIdea,
    ideaDraft: saved.ideaDraft,
    buildReady: saved.buildReady,
    betterAngle: saved.betterAngle,
    weakAssumptions: saved.weakAssumptions,
    readiness: saved.readiness,
    restored: true,
  }
}

export function useThinkSpace() {
  const initial = useRef(initialFromStorage()).current

  const [messages, setMessages] = useState<ThinkMessage[]>(initial.messages)
  const messagesRef = useRef<ThinkMessage[]>(initial.messages)
  const [loading, setLoading] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)
  const [lastRefinedIdea, setLastRefinedIdea] = useState(initial.lastRefinedIdea)
  const [ideaDraft, setIdeaDraft] = useState<ThinkIdeaDraft>(initial.ideaDraft)
  const ideaDraftRef = useRef<ThinkIdeaDraft>(initial.ideaDraft)
  const [buildReady, setBuildReady] = useState(initial.buildReady)
  const [betterAngle, setBetterAngle] = useState(initial.betterAngle)
  const [weakAssumptions, setWeakAssumptions] = useState<string[]>(initial.weakAssumptions)
  const [readiness, setReadiness] = useState<ThinkReadiness>(initial.readiness)
  const [sessionRestored, setSessionRestored] = useState(initial.restored)
  const abortRef = useRef<AbortController | null>(null)
  const pendingUserMsgIdRef = useRef<string | null>(null)
  const pendingInputRef = useRef<string | null>(null)

  useEffect(() => {
    messagesRef.current = messages
  }, [messages])

  useEffect(() => {
    ideaDraftRef.current = ideaDraft
  }, [ideaDraft])

  useEffect(() => {
    if (loading || messages.length === 0) return
    saveThinkSession({
      messages,
      lastRefinedIdea,
      ideaDraft,
      buildReady,
      betterAngle,
      weakAssumptions,
      readiness,
    })
  }, [
    messages,
    lastRefinedIdea,
    ideaDraft,
    buildReady,
    betterAngle,
    weakAssumptions,
    readiness,
    loading,
  ])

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
    setSessionRestored(false)

    const userMsg: ThinkMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
    }
    pendingUserMsgIdRef.current = userMsg.id

    const historyBefore = messagesRef.current
    const withUser = [...historyBefore, userMsg]
    messagesRef.current = withUser
    setMessages(withUser)

    setLoading(true)
    try {
      const response = await askThinkExist(
        trimmed,
        mode,
        controller.signal,
        historyBefore,
        ideaDraftRef.current,
      )
      setLastRefinedIdea(response.refinedIdea || '')
      const nextDraft = response.ideaDraft ?? EMPTY_IDEA_DRAFT
      setIdeaDraft(nextDraft)
      ideaDraftRef.current = nextDraft
      setBuildReady(response.buildReady)
      setBetterAngle(response.betterAngle || '')
      setWeakAssumptions(response.weakAssumptions ?? [])
      if (response.buildReady) setReadiness('ready')
      const existMsg: ThinkMessage = {
        id: crypto.randomUUID(),
        role: 'exist',
        content: response.critique,
        response,
        createdAt: new Date().toISOString(),
      }
      const withExist = [...withUser, existMsg]
      messagesRef.current = withExist
      setMessages(withExist)
      pendingInputRef.current = null
      pendingUserMsgIdRef.current = null
      return null
    } catch (err) {
      if (isAbortError(err)) {
        const msgId = pendingUserMsgIdRef.current
        const restoredHistory = msgId
          ? messagesRef.current.filter((m) => m.id !== msgId)
          : historyBefore
        messagesRef.current = restoredHistory
        setMessages(restoredHistory)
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

  const dismissSessionRestored = useCallback(() => setSessionRestored(false), [])

  const reset = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
    pendingInputRef.current = null
    pendingUserMsgIdRef.current = null
    messagesRef.current = []
    ideaDraftRef.current = EMPTY_IDEA_DRAFT
    clearThinkSession()
    setMessages([])
    setLastRefinedIdea('')
    setIdeaDraft(EMPTY_IDEA_DRAFT)
    setBuildReady(false)
    setBetterAngle('')
    setWeakAssumptions([])
    setReadiness('drafting')
    setValidationError(null)
    setSessionRestored(false)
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
      betterAngle,
      weakAssumptions,
      readiness,
      hasMessages,
      sessionRestored,
      sendMessage,
      cancelReasoning,
      clearValidationError,
      dismissSessionRestored,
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
      betterAngle,
      weakAssumptions,
      readiness,
      hasMessages,
      sessionRestored,
      sendMessage,
      cancelReasoning,
      clearValidationError,
      dismissSessionRestored,
      markReady,
      markDrafting,
      prepareBuild,
      reset,
    ],
  )
}
