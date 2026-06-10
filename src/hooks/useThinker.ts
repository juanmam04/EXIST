import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ThinkMode, ThinkResponse, ThinkRevision } from '../types/think'
import type { Idea } from '../types/idea'
import { askThinkExist } from '../services/thinkApi'
import { assessIdeaInput } from '../services/assessIdeaInput'

function isAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === 'AbortError'
}

function latestAnalysisFromIdea(idea: Idea | null): ThinkResponse | null {
  if (!idea) return null
  const last = [...idea.conversationHistory].reverse().find((m) => m.response)
  return last?.response ?? null
}

function revisionsFromIdea(idea: Idea | null): ThinkRevision[] {
  if (!idea) return []
  const revisions: ThinkRevision[] = []
  for (let i = 0; i < idea.conversationHistory.length; i++) {
    const msg = idea.conversationHistory[i]
    if (msg.role === 'user' && idea.conversationHistory[i + 1]?.response) {
      const next = idea.conversationHistory[i + 1]
      revisions.push({
        id: msg.id,
        draft: msg.content,
        mode: 'improve',
        response: next.response!,
        createdAt: msg.createdAt,
      })
      i++
    }
  }
  return revisions
}

export function useThinker(idea: Idea | null, onUpdate: (data: Partial<Idea>) => void) {
  const [draft, setDraft] = useState('')
  const [analysis, setAnalysis] = useState<ThinkResponse | null>(null)
  const [revisions, setRevisions] = useState<ThinkRevision[]>([])
  const [loading, setLoading] = useState(false)
  const [assessing, setAssessing] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const pendingFocusRef = useRef<string | null>(null)

  useEffect(() => {
    if (idea) {
      setDraft(idea.rawText)
      setAnalysis(latestAnalysisFromIdea(idea))
      setRevisions(revisionsFromIdea(idea))
    }
  }, [idea?.id])

  const cancelRefine = useCallback(() => {
    if ((!loading && !assessing) || !abortRef.current) return null
    abortRef.current.abort()
    return pendingFocusRef.current
  }, [loading, assessing])

  const refine = useCallback(
    async (mode: ThinkMode = 'improve', focusNote?: string) => {
      const base = draft.trim()
      if (!base || loading) return null

      const focus = focusNote?.trim() || ''
      const input = focus ? `${base}\n\n[Focus: ${focus}]` : base

      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller
      pendingFocusRef.current = focus || null
      setValidationError(null)
      setAssessing(true)

      try {
        const assessment = await assessIdeaInput(input, controller.signal)
        if (!assessment.valid) {
          setValidationError(assessment.reason)
          return null
        }
      } catch (err) {
        if (isAbortError(err)) return pendingFocusRef.current
        throw err
      } finally {
        setAssessing(false)
      }

      setLoading(true)

      try {
        const response = await askThinkExist(input, mode, controller.signal)
        const revision: ThinkRevision = {
          id: crypto.randomUUID(),
          draft: base,
          mode,
          response,
          createdAt: new Date().toISOString(),
        }
        setAnalysis(response)
        setRevisions((prev) => {
          const next = [...prev, revision]
          const history = next.flatMap((r) => [
            {
              id: `${r.id}-d`,
              role: 'user' as const,
              content: r.draft,
              createdAt: r.createdAt,
            },
            {
              id: `${r.id}-a`,
              role: 'exist' as const,
              content: r.response.critique,
              response: r.response,
              createdAt: r.createdAt,
            },
          ])
          onUpdate({
            rawText: draft,
            conversationHistory: history,
            summary: response.refinedIdea,
            assumptions: response.weakAssumptions,
            mvpSummary: response.refinedIdea,
          })
          return next
        })
        pendingFocusRef.current = null
        return null
      } catch (err) {
        if (isAbortError(err)) {
          const restored = pendingFocusRef.current
          pendingFocusRef.current = null
          return restored
        }
        throw err
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null
        }
        setLoading(false)
      }
    },
    [draft, loading, onUpdate],
  )

  const applyRefinedToDraft = useCallback(() => {
    if (analysis?.refinedIdea) {
      setDraft(analysis.refinedIdea)
      onUpdate({ rawText: analysis.refinedIdea })
    }
  }, [analysis, onUpdate])

  const applySuggestedAction = useCallback(
    (mode: ThinkMode) => {
      void refine(mode)
    },
    [refine],
  )

  const saveDraft = useCallback(() => {
    onUpdate({ rawText: draft })
  }, [draft, onUpdate])

  return useMemo(
    () => ({
      draft,
      setDraft,
      analysis,
      revisions,
      loading,
      assessing,
      validationError,
      refine,
      cancelRefine,
      applyRefinedToDraft,
      applySuggestedAction,
      saveDraft,
    }),
    [
      draft,
      analysis,
      revisions,
      loading,
      assessing,
      validationError,
      refine,
      cancelRefine,
      applyRefinedToDraft,
      applySuggestedAction,
      saveDraft,
    ],
  )
}
