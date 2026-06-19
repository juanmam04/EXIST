import { resolvePreviewTargetScreen, screenToPagePath } from '../../lib/resolvePreviewTargetScreen'
import type { ClassifiedMessage } from '../buildStudio/messageClassifier'
import type { NormalizedIntent } from '../buildStudio/intentNormalizer'
import { toEngineIntent } from '../buildEngine/intentNormalizer'
import type { EngineIntent } from '../buildEngine/types'
import type { BuilderPlanParams } from './planParams'
import type { BuilderContext, BuilderTarget } from './types'

const CURRENT_PAGE_DESIGN_INTENTS = new Set<EngineIntent>([
  'improve_design',
  'improve_screen_design',
  'change_design_variant',
  'add_interactive_background',
])

const DESIGN_TO_PROFESSIONAL = new Set<EngineIntent>(['improve_design'])

export function resolveBuilderTarget(
  context: BuilderContext,
  _intent: EngineIntent,
  params?: BuilderPlanParams,
): BuilderTarget {
  const screen = resolvePreviewTargetScreen(context.previewRoute, context.pageIds, params?.screen)
  const pagePath = screenToPagePath(screen)
  const pageTitle = context.studio.appState.pages.find((p) => p.id === screen)?.title
  return { screen, pagePath, pageTitle }
}

export function resolveBuilderIntent(
  classified: ClassifiedMessage,
  normalized: NormalizedIntent,
  context: BuilderContext,
): { intent: EngineIntent; params: BuilderPlanParams } {
  let intent = toEngineIntent(classified, normalized)
  const params: BuilderPlanParams = { ...normalized.params }

  if (context.hasCurrentPage && DESIGN_TO_PROFESSIONAL.has(intent) && !params.screen) {
    intent = 'improve_current_page_professionally'
  }

  if (intent === 'improve_screen_design' && context.hasCurrentPage && !params.screen) {
    params.screen = context.previewRoute
  }

  if (intent === 'add_interactive_background' && context.hasCurrentPage) {
    params.screen = resolvePreviewTargetScreen(context.previewRoute, context.pageIds, params.screen)
  }

  if (intent === 'improve_current_page_professionally' && !context.hasProjectFiles && !context.hasCurrentPage) {
    intent = 'generate_mvp'
  }

  if (intent === 'improve_current_page_professionally' && context.hasCurrentPage && !context.hasProjectFiles) {
    intent = 'generate_mvp'
  }

  if (intent === 'fix_error' && context.studio.previewContext?.error) {
    params.previewError = context.studio.previewContext.error
  }

  if (intent === 'generate_mvp' || intent === 'improve_current_page_professionally') {
    return {
      intent,
      params: {
        ...params,
        previewRoute: context.previewRoute,
        pageIds: context.pageIds,
        screen: resolvePreviewTargetScreen(context.previewRoute, context.pageIds, params.screen),
      },
    }
  }

  if (context.hasCurrentPage && CURRENT_PAGE_DESIGN_INTENTS.has(intent)) {
    params.screen = resolvePreviewTargetScreen(context.previewRoute, context.pageIds, params.screen)
    params.previewRoute = context.previewRoute
    params.pageIds = context.pageIds
  }

  return { intent, params }
}
