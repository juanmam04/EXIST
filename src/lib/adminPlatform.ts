import type { Build } from '../types/build'
import type { Idea } from '../types/idea'
import { getIdeas } from '../services/ideaService'
import { loadFeaturedBuildIds } from './adminStorage'
import { getAppOrigin } from './appUrl'

export function loadAllIdeas(): Idea[] {
  return getIdeas()
}

export function getPublicBuilds(builds: Build[]): Build[] {
  return builds.filter((b) => b.workspace.publicMeta.isPublic)
}

export function getLaunchingBuilds(builds: Build[]): Build[] {
  return builds.filter((b) => b.workspace.stage === 'launching')
}

export function getLaunchedBuilds(builds: Build[]): Build[] {
  return builds.filter((b) => b.workspace.stage === 'launched')
}

export function getFeedbackWantedBuilds(builds: Build[]): Build[] {
  return builds.filter(
    (b) => b.workspace.publicMeta.isPublic && b.workspace.publicMeta.feedbackWanted,
  )
}

export function countIdeasByStatus(ideas: Idea[]) {
  return {
    exploring: ideas.filter((i) => i.status === 'exploring').length,
    saved: ideas.filter((i) => i.status === 'saved').length,
    refined: ideas.filter((i) => i.status === 'refined').length,
    readyToBuild: ideas.filter((i) => i.status === 'ready_to_build').length,
    converted: ideas.filter((i) => i.status === 'converted').length,
    archived: ideas.filter((i) => i.status === 'archived').length,
  }
}

export function getFeaturedBuildIds(): string[] {
  return loadFeaturedBuildIds()
}

export function buildPublicUrl(slug: string): string {
  const origin = getAppOrigin()
  return origin ? `${origin}/p/${slug}` : `/p/${slug}`
}

export function buildWorkspaceUrl(buildId: string, tab?: string): string {
  const base = `/app/builds/${buildId}`
  return tab ? `${base}?tab=${tab}` : base
}
