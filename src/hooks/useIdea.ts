import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Idea, RefinedIdeaOutput } from '../types/idea'
import { getIdeaById } from '../services/ideaService'
import { useIdeasContext } from '../context/IdeasContext'

export function useIdea(id: string | undefined) {
  const ctx = useIdeasContext()
  const [idea, setIdea] = useState<Idea | null>(null)
  const [loading, setLoading] = useState(true)

  const reload = useCallback(() => {
    if (!id) {
      setIdea(null)
      setLoading(false)
      return
    }
    const fromList = ctx.ideas.find((i) => i.id === id)
    const fromStorage = getIdeaById(id)
    setIdea(fromList ?? fromStorage)
    setLoading(false)
  }, [id, ctx.ideas])

  useEffect(() => {
    reload()
  }, [reload])

  const updateIdea = useCallback(
    (data: Partial<Idea>) => {
      if (!id) return null
      const updated = ctx.updateIdea(id, data)
      reload()
      return updated
    },
    [ctx, id, reload],
  )

  const archiveIdea = useCallback(() => {
    if (!id) return null
    const updated = ctx.archiveIdea(id)
    reload()
    return updated
  }, [ctx, id, reload])

  const convertIdeaToBuild = useCallback(
    (buildId: string) => {
      if (!id) return null
      const updated = ctx.convertIdeaToBuild(id, buildId)
      reload()
      return updated
    },
    [ctx, id, reload],
  )

  const generateRefined = useCallback(async (): Promise<RefinedIdeaOutput | null> => {
    if (!id) return null
    return ctx.generateRefinedIdeaFromHistory(id)
  }, [ctx, id])

  const saveRefinedVersion = useCallback(
    (refined: RefinedIdeaOutput, mode: 'replace' | 'new') => {
      if (!id) throw new Error('No idea id')
      const result = ctx.saveRefinedVersion(id, refined, mode)
      reload()
      return result
    },
    [ctx, id, reload],
  )

  return useMemo(
    () => ({
      idea,
      loading,
      updateIdea,
      archiveIdea,
      convertIdeaToBuild,
      generateRefined,
      saveRefinedVersion,
      reload,
    }),
    [
      idea,
      loading,
      updateIdea,
      archiveIdea,
      convertIdeaToBuild,
      generateRefined,
      saveRefinedVersion,
      reload,
    ],
  )
}
