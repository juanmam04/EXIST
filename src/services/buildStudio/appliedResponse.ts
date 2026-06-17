import type { BuildPlan } from '../buildEngine/types'
import type { BuildContext } from './types'
import type { StudioMessageResult } from '../../types/studio'
import {
  appliedSummary,
  friendlyGitUnsynced,
  friendlyVersionLine,
  humanChangeBullets,
  nextStepHint,
  technicalDetailLines,
} from '../../lib/studioSurfaceCopy'

export interface AppliedResponse extends StudioMessageResult {}

export function buildAppliedResult(
  plan: BuildPlan,
  ctx: BuildContext,
  versionNumber: number,
  changedFiles: string[],
  lang: 'es' | 'en',
): AppliedResponse {
  return {
    summary: appliedSummary(plan, ctx.buildName, lang),
    changeBullets: humanChangeBullets(plan, lang),
    versionLine: friendlyVersionLine(versionNumber, lang),
    statusLine: friendlyGitUnsynced(lang),
    nextHint: nextStepHint(plan, lang),
    advancedDetails: technicalDetailLines(changedFiles, lang),
  }
}

/** Chat default: simple surface only — no file paths, no jargon */
export function formatSimpleAppliedMessage(res: AppliedResponse): string {
  const lines = [res.summary, '', ...res.changeBullets.map((b) => `· ${b}`)]
  if (res.versionLine) lines.push('', res.versionLine)
  if (res.statusLine) lines.push(res.statusLine)
  return lines.join('\n')
}

export function summarizeLastChange(
  buildName: string,
  lastResult: StudioMessageResult | undefined,
  versionNumber: number | undefined,
  lang: 'es' | 'en',
): string {
  if (!lastResult) {
    return lang === 'es'
      ? 'Todavía no apliqué cambios en esta conversación. Pedime algo como “mejorá el diseño” o “haceme la app”.'
      : "I haven't applied changes in this conversation yet. Try “improve the design” or “build the app”."
  }

  const intro = lang === 'es' ? `Sobre ${buildName}, en el último paso:` : `On ${buildName}, in the last step:`
  const lines = [
    intro,
    lastResult.summary,
    '',
    ...lastResult.changeBullets.map((b) => `· ${b}`),
  ]
  if (versionNumber != null) {
    lines.push('', friendlyVersionLine(versionNumber, lang))
  }
  return lines.join('\n')
}
