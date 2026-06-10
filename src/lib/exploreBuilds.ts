import type { ExploreBuild } from '../lib/mockExplore'
import type { Build } from '../types/build'
import { loadBuilds } from './storage'
import { normalizeBuilds } from './normalizeBuild'
import { loadFeaturedBuildIds } from './adminStorage'

function buildToExplore(b: Build, builderName: string): ExploreBuild {
  const meta = b.workspace.publicMeta
  const latest = b.workspace.changelog[0]
  return {
    id: b.id,
    slug: meta.slug,
    name: b.name,
    builder: builderName,
    stage: b.workspace.stage,
    description: b.executionSystem.whatYoureBuilding,
    problem: meta.problem,
    latestUpdate: latest?.publicUpdate ?? b.workspace.nextAction,
    followers: meta.followerCount,
    waitlistCount: meta.waitlistCount,
    repoConnected: b.workspace.github.status === 'connected',
    feedbackWanted: meta.feedbackWanted,
    category: meta.category,
    updatedAt: b.updatedAt,
    launchedAt: b.workspace.stage === 'launched' ? b.updatedAt : undefined,
  }
}

export function getExploreBuilds(builderName = 'You'): ExploreBuild[] {
  return normalizeBuilds(loadBuilds())
    .filter((b) => b.workspace.publicMeta.isPublic)
    .map((b) => buildToExplore(b, builderName))
<<<<<<< HEAD
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
=======

  const mockIds = new Set(MOCK_EXPLORE_BUILDS.map((m) => m.slug))
  const uniqueLocal = localPublic.filter((b) => !mockIds.has(b.slug))
  const featured = new Set(loadFeaturedBuildIds())

  return [...uniqueLocal, ...MOCK_EXPLORE_BUILDS].sort((a, b) => {
    const aFeatured = featured.has(a.id) ? 1 : 0
    const bFeatured = featured.has(b.id) ? 1 : 0
    if (aFeatured !== bFeatured) return bFeatured - aFeatured
    return b.updatedAt.localeCompare(a.updatedAt)
  })
>>>>>>> 0b8b88049ffc5b797f98f54917119975fba3bf83
}

export function getPublicBuildBySlug(slug: string, builderName = 'You'): ExploreBuild | null {
  const all = getExploreBuilds(builderName)
  return all.find((b) => b.slug === slug) ?? null
}

export function getBuildBySlug(slug: string): Build | null {
  const builds = normalizeBuilds(loadBuilds())
  return builds.find((b) => b.workspace.publicMeta.slug === slug) ?? null
}
