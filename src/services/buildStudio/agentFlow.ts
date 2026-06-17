import type { BuildPlan } from '../buildEngine/types'
import type { BuildContext } from './types'
import type {
  AgentMessageType,
  AgentWorkingStep,
  BuildActivityStep,
  StudioChatSuggestion,
  StudioProposal,
} from '../../types/studio'

export type { AgentMessageType, AgentWorkingStep } from '../../types/studio'

export function outcomeToMessageType(
  outcome: string | undefined,
  status?: string,
): AgentMessageType | undefined {
  if (status === 'running') return 'assistant_working'
  switch (outcome) {
    case 'applied':
      return 'assistant_result'
    case 'proposed':
      return 'assistant_plan'
    case 'clarification':
    case 'data_detected':
      return 'assistant_clarification'
    case 'failed_to_apply':
      return 'assistant_error'
    case 'info':
    case 'unsupported':
      return 'assistant_clarification'
    default:
      return undefined
  }
}

export function planItemsForIntent(plan: BuildPlan, lang: 'es' | 'en'): string[] {
  switch (plan.intent) {
    case 'improve_current_page_professionally':
      return lang === 'es'
        ? [
            'Jerarquía del hero',
            'Headline y subheadline',
            'Estilo del CTA',
            'Espaciado de secciones',
            'Cards y estructura visual',
            'Copy específico del producto',
          ]
        : [
            'Hero hierarchy',
            'Headline and subheadline',
            'CTA styling',
            'Section spacing',
            'Cards and visual structure',
            'Product-specific copy',
          ]
    case 'add_interactive_background':
      return lang === 'es'
        ? ['Fondo oscuro premium', 'Grid sutil', 'Glow azul', 'Mejor contraste de lectura']
        : ['Dark premium background', 'Subtle grid', 'Blue glow', 'Better reading contrast']
    case 'generate_mvp':
      return lang === 'es'
        ? ['Página principal', 'Pantallas core del producto', 'Configuración y módulos', 'Rutas de preview']
        : ['Home page', 'Core product screens', 'Config and modules', 'Preview routes']
    case 'add_auth':
      return lang === 'es'
        ? ['Página de login', 'Rutas y navegación', 'Módulo de auth', 'Variables de entorno']
        : ['Login page', 'Routes and navigation', 'Auth module', 'Environment variables']
    case 'add_mercado_pago':
    case 'add_payments':
    case 'add_stripe':
      return lang === 'es'
        ? ['Pricing / Checkout', 'Módulo de pagos', 'Variables Mercado Pago / Stripe', 'Requisitos externos']
        : ['Pricing / Checkout', 'Payments module', 'Payment env vars', 'External setup']
    default:
      return plan.fileOperations.map((f) => f.description).slice(0, 6)
  }
}

export function affectedAreasForPlan(plan: BuildPlan, lang: 'es' | 'en'): string[] {
  const areas = plan.affectedAreas.length ? plan.affectedAreas : ['UI']
  const labels: Record<string, string> =
    lang === 'es'
      ? {
          UI: 'Página actual',
          Data: 'Datos',
          Auth: 'Auth',
          Payments: 'Pagos',
          Admin: 'Admin',
          Environment: 'Entorno',
          Launch: 'Lanzamiento',
          External: 'Externo',
        }
      : {
          UI: 'Current page',
          Data: 'Data',
          Auth: 'Auth',
          Payments: 'Payments',
          Admin: 'Admin',
          Environment: 'Environment',
          Launch: 'Launch',
          External: 'External',
        }

  const base = areas.map((a) => labels[a] ?? a)
  if (plan.intent.includes('improve') || plan.intent === 'add_interactive_background') {
    if (!base.includes(labels.UI)) base.unshift(labels.UI)
    if (lang === 'es') {
      if (!base.includes('Tema')) base.push('Tema')
      if (!base.includes('Copy')) base.push('Copy')
      if (!base.includes('Preview')) base.push('Preview')
    } else {
      if (!base.includes('Theme')) base.push('Theme')
      if (!base.includes('Copy')) base.push('Copy')
      if (!base.includes('Preview')) base.push('Preview')
    }
  }
  return [...new Set(base)]
}

export function buildUnderstandingLine(
  plan: BuildPlan,
  proposal: StudioProposal,
  ctx: BuildContext,
  lang: 'es' | 'en',
  targetScreen?: string,
): string {
  const target =
    targetScreen && targetScreen !== 'home'
      ? lang === 'es'
        ? `la pantalla ${targetScreen}`
        : `the ${targetScreen} screen`
      : lang === 'es'
        ? 'la página actual'
        : 'the current page'

  switch (plan.intent) {
    case 'improve_current_page_professionally':
      return lang === 'es'
        ? `Entendido. Voy a mejorar ${target} para que se vea más profesional.`
        : `Got it. I'll improve ${target} to look more professional.`
    case 'add_interactive_background':
      return lang === 'es'
        ? `Entendido. Voy a agregar un fondo interactivo premium en ${target}.`
        : `Got it. I'll add a premium interactive background on ${target}.`
    case 'generate_mvp':
      return lang === 'es'
        ? `Entendido. Voy a generar el MVP de ${ctx.buildName} según tu idea.`
        : `Got it. I'll generate the MVP for ${ctx.buildName} based on your idea.`
    case 'change_primary_button_color':
    case 'change_accent_color':
      return lang === 'es'
        ? 'Entendido. Voy a cambiar el color del botón principal.'
        : "Got it. I'll change the primary button color."
    default:
      return proposal.understanding || plan.summary
  }
}

export function buildNextActions(
  plan: BuildPlan,
  lang: 'es' | 'en',
  gitConnected: boolean,
): StudioChatSuggestion[] {
  const actions: StudioChatSuggestion[] = []

  if (gitConnected) {
    actions.push({
      id: 'commit',
      label: lang === 'es' ? 'Commit a GitHub' : 'Commit to GitHub',
      command: lang === 'es' ? 'guardá los cambios en github' : 'save changes to github',
    })
  }

  switch (plan.intent) {
    case 'improve_current_page_professionally':
    case 'improve_design':
      actions.push({
        id: 'more-premium',
        label: lang === 'es' ? 'Más premium' : 'More premium',
        command: lang === 'es' ? 'más premium' : 'more premium',
      })
      actions.push({
        id: 'bg',
        label: lang === 'es' ? 'Fondo interactivo' : 'Interactive background',
        command: lang === 'es' ? 'ponele un fondo interactivo' : 'add an interactive background',
      })
      break
    case 'generate_mvp':
      actions.push({
        id: 'auth',
        label: lang === 'es' ? 'Agregar login' : 'Add login',
        command: lang === 'es' ? 'agregá login' : 'add login',
      })
      break
    case 'add_auth':
      actions.push({
        id: 'launch',
        label: lang === 'es' ? 'Qué falta para lanzar' : 'Launch blockers',
        command: lang === 'es' ? 'qué falta para lanzar' : "what's blocking launch",
      })
      break
    default:
      actions.push({
        id: 'improve',
        label: lang === 'es' ? 'Seguir mejorando' : 'Keep improving',
        command: lang === 'es' ? 'mejorá el diseño' : 'improve the design',
      })
  }

  return actions.slice(0, 3)
}

export function defaultWorkingSteps(lang: 'es' | 'en'): AgentWorkingStep[] {
  return [
    {
      id: 'understand',
      label: lang === 'es' ? 'Entendiendo pedido' : 'Understanding request',
      description: lang === 'es' ? 'Interpretando lo que querés lograr.' : 'Interpreting what you want.',
      status: 'done',
    },
    {
      id: 'context',
      label: lang === 'es' ? 'Leyendo página actual' : 'Reading current page',
      description: lang === 'es' ? 'Uso la preview como objetivo.' : 'Using the preview as the target.',
      status: 'running',
    },
    {
      id: 'plan',
      label: lang === 'es' ? 'Planificando cambios' : 'Planning changes',
      description: '…',
      status: 'waiting',
    },
    {
      id: 'apply',
      label: lang === 'es' ? 'Aplicando cambios' : 'Applying changes',
      description: '…',
      status: 'waiting',
    },
    {
      id: 'preview',
      label: lang === 'es' ? 'Actualizando preview' : 'Updating preview',
      description: '…',
      status: 'waiting',
    },
    {
      id: 'version',
      label: lang === 'es' ? 'Creando versión' : 'Creating version',
      description: '…',
      status: 'waiting',
    },
  ]
}

export function activityStepsToWorkingSteps(steps: BuildActivityStep[]): AgentWorkingStep[] {
  return steps.map((s) => ({
    id: s.id,
    label: s.label,
    description: s.description,
    status:
      s.status === 'done'
        ? 'done'
        : s.status === 'running'
          ? 'running'
          : s.status === 'failed'
            ? 'failed'
            : 'waiting',
  }))
}

export function patchWorkingStep(
  steps: AgentWorkingStep[],
  stepId: string,
  patch: Partial<Pick<AgentWorkingStep, 'status' | 'description' | 'label'>>,
): AgentWorkingStep[] {
  return steps.map((s) => (s.id === stepId ? { ...s, ...patch } : s))
}

export function enrichProposalForAgent(
  plan: BuildPlan,
  proposal: StudioProposal,
  ctx: BuildContext,
  lang: 'es' | 'en',
): StudioProposal {
  const items = planItemsForIntent(plan, lang)
  const areas = affectedAreasForPlan(plan, lang)
  return {
    ...proposal,
    understanding: buildUnderstandingLine(plan, proposal, ctx, lang, plan.screen),
    proposedChanges: items.length ? items : proposal.proposedChanges,
    agentAffectedAreas: areas,
    requiresConfirmation: proposal.requiresConfirmation || !proposal.canAutoApply,
  }
}
