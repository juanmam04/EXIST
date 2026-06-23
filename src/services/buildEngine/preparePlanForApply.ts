import { STUDIO_CAPABILITIES } from '../../lib/studioConfig'
import type { BuildContext } from '../buildStudio/types'
import { repairAgentDesignPlan } from './agentDesignRepair'
import { compilePlanCheck } from './compilePlanCheck'
import { formatQualityIssues, validatePlanQuality } from './studioQualityGate'
import type { BuildPlan } from './types'

export interface PreparedPlanResult {
  plan: BuildPlan
  ready: boolean
  repaired: boolean
  issues: string[]
  blockMessage?: string
}

/**
 * Every apply goes through repair + quality gate (+ compile check) so Build Studio never ships broken files.
 */
export async function preparePlanForApply(
  buildId: string,
  ctx: BuildContext,
  plan: BuildPlan,
  lang: 'es' | 'en',
): Promise<PreparedPlanResult> {
  if (!STUDIO_CAPABILITIES.applyQualityGate) {
    return { plan, ready: true, repaired: false, issues: [] }
  }

  let repaired = false
  let current = plan

  const firstPass = repairAgentDesignPlan(buildId, ctx, current)
  if (firstPass.fileOperations !== plan.fileOperations) {
    repaired = true
    current = firstPass
  }

  let report = validatePlanQuality(buildId, current)
  if (!report.ok && report.warnings.length && !report.issues.length) {
    report = { ...report, ok: true }
  }

  if (!report.ok) {
    const secondPass = repairAgentDesignPlan(buildId, ctx, current)
    if (secondPass.fileOperations !== current.fileOperations) {
      repaired = true
      current = secondPass
      report = validatePlanQuality(buildId, current)
    }
  }

  if (!report.ok) {
    return {
      plan: current,
      ready: false,
      repaired,
      issues: report.issues.map((i) => `${i.path}: ${i.message}`),
      blockMessage: formatQualityIssues(report.issues, lang),
    }
  }

  const compile = await compilePlanCheck(buildId, current, plan.title)
  if (!compile.ok) {
    const msg =
      lang === 'es'
        ? `No apliqué cambios — el proyecto no compila:\n${compile.error ?? 'error desconocido'}`
        : `Did not apply — project would not compile:\n${compile.error ?? 'unknown error'}`
    return {
      plan: current,
      ready: false,
      repaired,
      issues: [compile.error ?? 'compile_failed'],
      blockMessage: msg,
    }
  }

  return {
    plan: current,
    ready: true,
    repaired,
    issues: [],
  }
}
