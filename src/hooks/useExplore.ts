import { useMemo, useState } from 'react'
import type { ExploreBuild } from '../lib/mockExplore'
import { EXPLORE_CATEGORIES, EXPLORE_SECTIONS } from '../lib/mockExplore'
import { getExploreBuilds } from '../lib/exploreBuilds'
import { useAuth } from '../context/AuthContext'

export function useExplore() {
  const { user } = useAuth()
  const [category, setCategory] = useState<string>('All')
  const [query, setQuery] = useState('')

  const allBuilds = useMemo(
    () => getExploreBuilds(user?.name ?? 'Builder'),
    [user?.name],
  )

  const filtered = useMemo(() => {
    let list = allBuilds
    if (category !== 'All') {
      list = list.filter((b) => b.category === category)
    }
    const q = query.trim().toLowerCase()
    if (q) {
      list = list.filter(
        (b) =>
          b.name.toLowerCase().includes(q) ||
          b.description.toLowerCase().includes(q) ||
          b.builder.toLowerCase().includes(q),
      )
    }
    return list
  }, [allBuilds, category, query])

  const sections = useMemo(() => {
    const now = Date.now()
    const weekAgo = now - 7 * 24 * 60 * 60 * 1000

    const bySection: Record<string, ExploreBuild[]> = {
      trending: [...filtered].sort((a, b) => b.followers - a.followers).slice(0, 6),
      new: [...filtered].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 6),
      shipping: filtered
        .filter((b) => new Date(b.updatedAt).getTime() >= weekAgo && b.stage === 'building')
        .slice(0, 6),
      launched: filtered.filter((b) => b.stage === 'launched' || b.launchedAt).slice(0, 6),
      feedback: filtered.filter((b) => b.feedbackWanted).slice(0, 6),
      repo: filtered.filter((b) => b.repoConnected).slice(0, 6),
    }
    return bySection
  }, [filtered])

  return {
    builds: filtered,
    sections,
    sectionMeta: EXPLORE_SECTIONS,
    categories: EXPLORE_CATEGORIES,
    category,
    setCategory,
    query,
    setQuery,
  }
}
