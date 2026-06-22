import type { BuildPlan } from './types'
import type { StudioAgentResponse } from '../studioAgentApi'
import type { BuildContext } from '../buildStudio/types'
import { repairAgentDesignPlan } from './agentDesignRepair'

function uid(): string {
  return crypto.randomUUID()
}

function inferAreas(paths: string[]): BuildPlan['affectedAreas'] {
  const areas = new Set<BuildPlan['affectedAreas'][number]>()
  for (const p of paths) {
    if (p.includes('/pages/') || p.endsWith('.css')) areas.add('UI')
    if (p.includes('auth') || p.includes('Auth')) areas.add('Auth')
    if (p.includes('payment') || p.includes('checkout')) areas.add('Payments')
    if (p.includes('config')) areas.add('Data')
    if (p.includes('admin')) areas.add('Admin')
  }
  if (areas.size === 0) areas.add('UI')
  return [...areas]
}

export function buildPlanFromAgentResponse(
  command: string,
  language: 'es' | 'en',
  agent: StudioAgentResponse,
  buildId: string,
  ctx: BuildContext,
): BuildPlan | null {
  if (!agent.fileOperations.length) return null

  const paths = agent.fileOperations.map((f) => f.path)

  const plan: BuildPlan = {
    id: uid(),
    intent: 'llm_agent',
    title: language === 'es' ? 'Cambios con IA' : 'AI changes',
    summary: agent.summary || agent.message,
    affectedAreas: inferAreas(paths),
    fileOperations: agent.fileOperations,
    requiresConfirmation: false,
    canAutoApply: true,
    readOnly: false,
    riskLevel: 'low',
    command,
    language,
  }

  return repairAgentDesignPlan(buildId, ctx, plan)
}
