import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ThinkMode, ThinkResponse, ThinkRevision } from '../types/think'
import type { Idea } from '../types/idea'
import { askThinkExist } from '../services/thinkApi'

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

  useEffect(() => {
    if (idea) {
      setDraft(idea.rawText)
      setAnalysis(latestAnalysisFromIdea(idea))
      setRevisions(revisionsFromIdea(idea))
    }
  }, [idea?.id])

  const refine = useCallback(
    async (mode: ThinkMode = 'improve', focusNote?: string) => {
      const base = draft.trim()
      if (!base || loading) return

      const input = focusNote?.trim() ? `${base}\n\n[Focus: ${focusNote.trim()}]` : base
      setLoading(true)

      try {
        const response = await askThinkExist(input, mode)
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
      } finally {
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
      refine,
      applyRefinedToDraft,
      applySuggestedAction,
      saveDraft,
    }),
    [
      draft,
      analysis,
      revisions,
      loading,
      refine,
      applyRefinedToDraft,
      applySuggestedAction,
      saveDraft,
    ],
  )
}
