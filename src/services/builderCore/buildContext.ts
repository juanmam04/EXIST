import type { Build } from '../../types/build'
import type { StudioMessage, StudioState } from '../../types/studio'
import * as projectFiles from '../projectFiles/projectFileService'
import { getOrCreateProductBrief } from './productBrain'
import type { BuilderContext } from './types'

export function assembleBuilderContext(
  buildId: string,
  build: Build,
  studio: Pick<
    StudioState,
    | 'previewRoute'
    | 'appState'
    | 'versions'
    | 'messages'
    | 'githubConnection'
    | 'buildMode'
    | 'gitSync'
    | 'previewContext'
    | 'conversationMemory'
  >,
  recentMessages: StudioMessage[] = [],
): BuilderContext {
  const productBrief = getOrCreateProductBrief(build)
  const pageIds = studio.appState.pages.map((p) => p.id)
  const previewRoute = studio.previewRoute || pageIds[0] || 'home'
  const hasProjectFiles = projectFiles.listFiles(buildId).length > 0
  const hasCurrentPage = pageIds.length > 0 && Boolean(previewRoute)

  const lastApplied = [...studio.messages].reverse().find((m) => m.role === 'exist' && m.outcome === 'applied')

  return {
    buildId,
    build,
    buildName: build.name,
    originalIdea: build.originalIdea,
    productBrief,
    studio,
    previewRoute,
    pageIds,
    hasCurrentPage,
    hasProjectFiles,
    recentMessages,
    lastAppliedVersionId: lastApplied?.versionId,
  }
}
