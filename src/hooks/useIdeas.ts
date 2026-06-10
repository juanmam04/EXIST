import { useMemo } from 'react'
import { useIdeasContext } from '../context/IdeasContext'

export function useIdeas() {
  const ctx = useIdeasContext()
  return useMemo(
    () => ({
      ideas: ctx.ideas,
      loading: ctx.loading,
      refresh: ctx.refresh,
      createIdea: ctx.createIdea,
      archiveIdea: ctx.archiveIdea,
    }),
    [ctx.ideas, ctx.loading, ctx.refresh, ctx.createIdea, ctx.archiveIdea],
  )
}
