import { useCallback, useMemo, useState } from 'react'
import type { ThinkMode, ThinkReadiness, ThinkResponse, ThinkRevision } from '../types/think'
import { askThinkExist } from '../services/thinkApi'
import { savePendingIdea } from '../lib/pendingIdea'

export function useThinkSpace() {
  const [draft, setDraft] = useState('')
  const [analysis, setAnalysis] = useState<ThinkResponse | null>(null)
  const [revisions, setRevisions] = useState<ThinkRevision[]>([])
  const [loading, setLoading] = useState(false)
  const [readiness, setReadiness] = useState<ThinkReadiness>('drafting')

  const refine = useCallback(
    async (mode: ThinkMode = 'improve', focusNote?: string) => {
      const base = draft.trim()
      if (!base || loading) return

      const input = focusNote?.trim() ? `${base}\n\n[Focus: ${focusNote.trim()}]` : base
      setLoading(true)

      try {
        const response = await askThinkExist(input, mode)
        setAnalysis(response)
        setRevisions((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            draft: base,
            mode,
            response,
            createdAt: new Date().toISOString(),
          },
        ])
      } finally {
        setLoading(false)
      }
    },
    [draft, loading],
  )

  const applyRefinedToDraft = useCallback(() => {
    if (analysis?.refinedIdea) setDraft(analysis.refinedIdea)
  }, [analysis])

  const markReady = useCallback(() => setReadiness('ready'), [])
  const markDrafting = useCallback(() => setReadiness('drafting'), [])

  const prepareBuild = useCallback(
    (idea?: string) => {
      const toSave = idea?.trim() || analysis?.refinedIdea || draft.trim()
      if (toSave) savePendingIdea(toSave)
      return toSave
    },
    [analysis, draft],
  )

  const reset = useCallback(() => {
    setDraft('')
    setAnalysis(null)
    setRevisions([])
    setReadiness('drafting')
  }, [])

  const hasContent = draft.trim().length > 0

  return useMemo(
    () => ({
      draft,
      setDraft,
      analysis,
      revisions,
      loading,
      readiness,
      hasContent,
      refine,
      applyRefinedToDraft,
      markReady,
      markDrafting,
      prepareBuild,
      reset,
    }),
    [
      draft,
      analysis,
      revisions,
      loading,
      readiness,
      hasContent,
      refine,
      applyRefinedToDraft,
      markReady,
      markDrafting,
      prepareBuild,
      reset,
    ],
  )
}
