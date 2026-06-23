import { STUDIO_CAPABILITIES } from '../../lib/studioConfig'
import type { Build } from '../../types/build'
import type { StudioMessage, StudioState } from '../../types/studio'
import type { BuildContext } from '../buildStudio/types'
import { isUnstyledDesignComplaint } from '../../lib/studioChatImages'
import {
  conversationHasStyleOrLoginIssue,
  isDemandInCodeApply,
} from '../studio/studioChatOrchestrator'
import { looksLikeBuildRequest, shouldInvokeBuildAgent } from '../buildStudio/studioMessageRouter'
import type { ClassifiedMessage } from '../buildStudio/studioMessageRouter'
import * as projectFiles from '../projectFiles/projectFileService'
import { handleBuildPrompt } from './buildEngine'
import { buildPlanFromAgentResponse } from './studioAgentPlan'
import type { EnginePromptResult } from './types'
import { prepareFilesForAgent } from '../studioAgentPayload'
import { runStudioAgentSmart, type StudioAgentJobView } from '../studioAgentJobApi'
import { fetchCloudFiles, syncProjectFilesToCloud } from '../projectFiles/projectFileCloud'
import {
  needsStyleRepairContext,
  styleRepairEngineResult,
  type StyleRepairContext,
} from './studioStyleRepair'
import type { StudioAgentRequest } from '../studioAgentApi'

export interface CommandEngineInput {
  build: Build
  buildCommand: string
  trimmed: string
  lang: 'es' | 'en'
  ctx: BuildContext
  studio: StudioState
  recentMessages: StudioMessage[]
  classified: ClassifiedMessage
  confirmedBuild: string | null
  imagePayload?: StudioAgentRequest['images']
  mergedAttachments?: unknown[]
  onAgentStep?: (job: StudioAgentJobView) => void
}

export async function runCommandEngine(input: CommandEngineInput): Promise<{
  engineResult: EnginePromptResult | null
  agentError: string | null
}> {
  const {
    build,
    buildCommand,
    trimmed,
    lang,
    ctx,
    studio,
    recentMessages,
    classified,
    confirmedBuild,
    imagePayload,
    mergedAttachments,
    onAgentStep,
  } = input

  const styleCtx: StyleRepairContext = {
    buildId: build.id,
    buildCommand,
    trimmed,
    lang,
    ctx,
    studio,
    build,
    recentMessages,
    confirmedBuild,
  }

  const needsStyleFix = needsStyleRepairContext(styleCtx)
  let engineResult: EnginePromptResult | null = null
  let agentError: string | null = null

  if (
    needsStyleFix ||
    isUnstyledDesignComplaint(buildCommand) ||
    conversationHasStyleOrLoginIssue(studio.messages) ||
    isDemandInCodeApply(trimmed, studio.messages)
  ) {
    engineResult = styleRepairEngineResult(styleCtx)
  }

  const projectFileList = projectFiles.listFiles(build.id).map((f) => ({
    path: f.path,
    content: f.content,
  }))
  const hasProjectFiles = projectFileList.length > 0

  if (
    !engineResult &&
    STUDIO_CAPABILITIES.llmFileGeneration &&
    hasProjectFiles &&
    (needsStyleFix ||
      isUnstyledDesignComplaint(buildCommand) ||
      Boolean(confirmedBuild) ||
      looksLikeBuildRequest(buildCommand) ||
      mergedAttachments?.length ||
      shouldInvokeBuildAgent(classified))
  ) {
    try {
      const userId = build.userId?.trim() ?? ''
      const preparedInline = prepareFilesForAgent(projectFileList)
      let agentInlineFiles: typeof preparedInline | undefined = preparedInline
      const previewError =
        studio.previewContext?.status === 'error' && studio.previewContext.error
          ? studio.previewContext.error
          : studio.conversationMemory?.lastPreviewError

      if (userId && STUDIO_CAPABILITIES.cloudFileStorage) {
        try {
          const cloudSynced = await syncProjectFilesToCloud(build.id, userId)
          if (cloudSynced) {
            const verified = await fetchCloudFiles(build.id, userId)
            if (verified.length > 0) agentInlineFiles = undefined
          }
        } catch (syncErr) {
          console.warn('[EXIST] Cloud file sync before agent failed:', syncErr)
        }
      }

      const agent = await runStudioAgentSmart(
        {
          buildId: build.id,
          userId,
          command: buildCommand,
          language: lang,
          buildName: build.name,
          originalIdea: build.originalIdea,
          productType: ctx.productType,
          market: ctx.market,
          files: agentInlineFiles,
          previewError,
          images: imagePayload,
          recentMessages: recentMessages
            .filter((m) => m.role === 'user' || m.role === 'exist')
            .slice(-8)
            .map((m) => ({
              role: m.role === 'user' ? ('user' as const) : ('assistant' as const),
              content: m.content,
            })),
        },
        onAgentStep,
      )

      const agentPlan = buildPlanFromAgentResponse(buildCommand, lang, agent, build.id, ctx)
      if (agentPlan) {
        engineResult = { outcome: 'proposed', message: agent.message, plan: agentPlan }
      } else if (looksLikeBuildRequest(buildCommand) || mergedAttachments?.length || confirmedBuild) {
        const localAfterAgent = handleBuildPrompt(build.id, buildCommand, ctx, recentMessages, {
          previewRoute: studio.previewRoute,
          pageIds: studio.appState.pages.map((p) => p.id),
          build,
          studio,
        })
        engineResult =
          localAfterAgent?.outcome === 'proposed'
            ? localAfterAgent
            : {
                outcome: agent.outcome === 'clarification' ? 'clarification' : 'info',
                message: agent.message,
              }
      } else {
        engineResult = {
          outcome: agent.outcome === 'clarification' ? 'clarification' : 'info',
          message: agent.message,
        }
      }
    } catch (agentErr) {
      console.warn('[EXIST] Studio AI agent failed:', agentErr)
      agentError = agentErr instanceof Error ? agentErr.message : String(agentErr)
    }
  }

  if (!engineResult) {
    if (needsStyleFix || conversationHasStyleOrLoginIssue(studio.messages) || confirmedBuild) {
      const repair = styleRepairEngineResult(styleCtx)
      if (repair) {
        engineResult = repair
        agentError = null
      }
    }

    if (agentError && hasProjectFiles && !engineResult) {
      const localFallback = handleBuildPrompt(build.id, buildCommand, ctx, recentMessages, {
        previewRoute: studio.previewRoute,
        pageIds: studio.appState.pages.map((p) => p.id),
        build,
        studio,
      })
      if (localFallback?.outcome === 'proposed') {
        engineResult = localFallback
        agentError = null
      }
    }

    if (
      !engineResult &&
      STUDIO_CAPABILITIES.llmFileGeneration &&
      hasProjectFiles &&
      (looksLikeBuildRequest(buildCommand) || mergedAttachments?.length || confirmedBuild) &&
      !needsStyleFix &&
      !conversationHasStyleOrLoginIssue(studio.messages)
    ) {
      engineResult = {
        outcome: 'info',
        message:
          agentError ??
          (lang === 'es'
            ? 'No pude completar tu pedido ahora. Probá de nuevo en un momento.'
            : 'Could not complete your request right now. Try again in a moment.'),
      }
    }
  }

  if (engineResult?.outcome !== 'proposed') {
    const repairFallback =
      conversationHasStyleOrLoginIssue(studio.messages) || needsStyleFix
        ? styleRepairEngineResult(styleCtx)
        : null
    if (repairFallback) {
      engineResult = repairFallback
    }
  }

  return { engineResult, agentError }
}
