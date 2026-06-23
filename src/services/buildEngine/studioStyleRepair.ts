import type { BuildContext } from '../buildStudio/types'
import type { StudioMessage } from '../../types/studio'
import { resolveStyleFixScreen } from '../../lib/studioChatImages'
import {
  conversationHasStyleOrLoginIssue,
  isDemandInCodeApply,
} from '../studio/studioChatOrchestrator'
import { shouldFixStylesNow } from '../../lib/studioChatImages'
import { buildLocalStyleRepairPlan } from './agentDesignRepair'
import { handleBuildPrompt } from './buildEngine'
import type { BuildPlan } from './types'
import type { EnginePromptResult } from './types'
import type { Build } from '../../types/build'
import type { StudioState } from '../../types/studio'

export interface StyleRepairContext {
  buildId: string
  buildCommand: string
  trimmed: string
  lang: 'es' | 'en'
  ctx: BuildContext
  studio: StudioState
  build: Build
  recentMessages: StudioMessage[]
  confirmedBuild: string | null
}

export function needsStyleRepairContext(ctx: StyleRepairContext): boolean {
  return (
    shouldFixStylesNow(ctx.trimmed, ctx.studio.messages, ctx.studio.previewRoute) ||
    Boolean(ctx.confirmedBuild) ||
    isDemandInCodeApply(ctx.trimmed, ctx.studio.messages) ||
    conversationHasStyleOrLoginIssue(ctx.studio.messages)
  )
}

/** Single entry point for local style repair — replaces duplicated branches in sendCommand. */
export function resolveStyleRepairPlan(ctx: StyleRepairContext): BuildPlan | null {
  const screen = resolveStyleFixScreen(ctx.buildCommand, ctx.studio.previewRoute)
  const repairPlan = buildLocalStyleRepairPlan(ctx.buildId, ctx.ctx, screen, ctx.lang)
  if (repairPlan) return repairPlan

  if (!needsStyleRepairContext(ctx)) return null

  const engineResult = handleBuildPrompt(
    ctx.buildId,
    ctx.lang === 'es' ? 'mejorá el diseño premium del login' : 'improve premium login design',
    ctx.ctx,
    ctx.recentMessages,
    {
      previewRoute: ctx.studio.previewRoute,
      pageIds: ctx.studio.appState.pages.map((p) => p.id),
      build: ctx.build,
      studio: ctx.studio,
    },
  )
  return engineResult?.outcome === 'proposed' ? engineResult.plan ?? null : null
}

export function styleRepairEngineResult(ctx: StyleRepairContext): EnginePromptResult | null {
  const plan = resolveStyleRepairPlan(ctx)
  if (!plan) return null
  return { outcome: 'proposed', message: plan.summary, plan }
}
