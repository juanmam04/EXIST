import type { BuildActivity, BuildActivityStep, BuildActivityStepStatus, StudioChange } from '../../types/studio'
import type { BuildPlan } from '../buildEngine/types'
import type { BuildContext } from './types'

function uid(): string {
  return crypto.randomUUID()
}

export const BUILD_STEP_IDS = [
  'understand',
  'context',
  'plan',
  'apply',
  'preview',
  'version',
  'launch',
  'ready',
] as const

export type BuildStepId = (typeof BUILD_STEP_IDS)[number]

function step(
  id: BuildStepId,
  label: string,
  description: string,
  status: BuildActivityStepStatus = 'waiting',
): BuildActivityStep {
  return { id, label, description, status }
}

export function createBuildActivity(commandId: string, userPrompt: string, lang: 'es' | 'en'): BuildActivity {
  const title =
    lang === 'es' ? `Construyendo: ${userPrompt.slice(0, 48)}${userPrompt.length > 48 ? '…' : ''}` : `Building: ${userPrompt.slice(0, 48)}${userPrompt.length > 48 ? '…' : ''}`

  return {
    id: uid(),
    commandId,
    userPrompt,
    title,
    status: 'running',
    steps: [
      step(
        'understand',
        lang === 'es' ? 'Entendiendo el pedido' : 'Understanding request',
        lang === 'es' ? 'Interpretando lo que querés lograr.' : 'Interpreting what you want to achieve.',
        'running',
      ),
      step(
        'context',
        lang === 'es' ? 'Leyendo tu app' : 'Reading app context',
        lang === 'es' ? 'Revisando pantallas, estilo y estado actual.' : 'Reviewing screens, style, and current state.',
      ),
      step(
        'plan',
        lang === 'es' ? 'Planificando cambios' : 'Planning changes',
        lang === 'es' ? 'Definiendo qué partes del producto tocar.' : 'Deciding which product areas to update.',
      ),
      step(
        'apply',
        lang === 'es' ? 'Aplicando cambios' : 'Applying changes',
        lang === 'es' ? 'Actualizando archivos del proyecto.' : 'Updating project files.',
      ),
      step(
        'preview',
        lang === 'es' ? 'Actualizando preview' : 'Updating preview',
        lang === 'es' ? 'Refrescando la vista previa local.' : 'Refreshing the local preview.',
      ),
      step(
        'version',
        lang === 'es' ? 'Guardando versión' : 'Creating version',
        lang === 'es' ? 'Creando un paso al que podés volver.' : 'Saving a step you can roll back to.',
      ),
      step(
        'launch',
        lang === 'es' ? 'Impacto en lanzamiento' : 'Launch impact',
        lang === 'es' ? 'Revisando qué falta para publicar.' : 'Checking launch readiness.',
      ),
      step(
        'ready',
        lang === 'es' ? 'Listo' : 'Ready',
        lang === 'es' ? 'Cambios aplicados.' : 'Changes applied.',
      ),
    ],
    createdAt: new Date().toISOString(),
  }
}

export function patchBuildActivityStep(
  activity: BuildActivity,
  stepId: BuildStepId,
  patch: Partial<Pick<BuildActivityStep, 'status' | 'description' | 'advancedDetails'>>,
): BuildActivity {
  const now = new Date().toISOString()
  return {
    ...activity,
    steps: activity.steps.map((s) =>
      s.id === stepId
        ? { ...s, ...patch, timestamp: patch.status === 'done' || patch.status === 'running' ? now : s.timestamp }
        : s,
    ),
  }
}

export function advanceBuildActivity(
  activity: BuildActivity,
  stepId: BuildStepId,
  description?: string,
  advancedDetails?: string,
): BuildActivity {
  let next = activity
  const idx = BUILD_STEP_IDS.indexOf(stepId)
  for (let i = 0; i < idx; i++) {
    const id = BUILD_STEP_IDS[i]
    const current = next.steps.find((s) => s.id === id)
    if (current && current.status !== 'done') {
      next = patchBuildActivityStep(next, id, { status: 'done' })
    }
  }
  next = patchBuildActivityStep(next, stepId, {
    status: 'running',
    ...(description ? { description } : {}),
    ...(advancedDetails ? { advancedDetails } : {}),
  })
  return next
}

export function completeBuildActivityStep(
  activity: BuildActivity,
  stepId: BuildStepId,
  description?: string,
  advancedDetails?: string,
  status: BuildActivityStepStatus = 'done',
): BuildActivity {
  let next = advanceBuildActivity(activity, stepId, description, advancedDetails)
  next = patchBuildActivityStep(next, stepId, {
    status,
    ...(description ? { description } : {}),
    ...(advancedDetails ? { advancedDetails } : {}),
  })
  return next
}

export function failApplyTransactionActivity(
  activity: BuildActivity,
  lang: 'es' | 'en',
): BuildActivity {
  let next = activity
  for (const id of ['understand', 'context', 'plan'] as BuildStepId[]) {
    const s = next.steps.find((x) => x.id === id)
    if (s && s.status !== 'done') {
      next = patchBuildActivityStep(next, id, { status: 'done' })
    }
  }
  next = patchBuildActivityStep(next, 'apply', {
    status: 'failed',
    description: lang === 'es' ? 'Intenté aplicar los cambios.' : 'Tried to apply changes.',
  })
  next = patchBuildActivityStep(next, 'preview', {
    status: 'failed',
    description:
      lang === 'es'
        ? 'Verificación falló: no hubo cambio real en archivos o preview.'
        : 'Verification failed: no real file or preview change.',
  })
  next = patchBuildActivityStep(next, 'version', {
    status: 'failed',
    description: lang === 'es' ? 'No se creó versión.' : 'No version created.',
  })
  next = patchBuildActivityStep(next, 'launch', {
    status: 'done',
    description: lang === 'es' ? 'Revisando qué falta para publicar.' : 'Checking launch readiness.',
  })
  next = patchBuildActivityStep(next, 'ready', {
    status: 'failed',
    description: lang === 'es' ? 'Sin cambios nuevos.' : 'No new changes.',
  })
  return {
    ...next,
    status: 'failed',
    completedAt: new Date().toISOString(),
  }
}

export function pauseBuildActivityForApproval(activity: BuildActivity, lang: 'es' | 'en'): BuildActivity {
  let next = activity
  for (const id of ['understand', 'context', 'plan'] as BuildStepId[]) {
    const s = next.steps.find((x) => x.id === id)
    if (s && s.status !== 'done') {
      next = patchBuildActivityStep(next, id, { status: 'done' })
    }
  }
  const applyDesc =
    lang === 'es'
      ? 'Revisá el plan en el chat y tocá «Aplicar cambios» para continuar.'
      : 'Review the plan in chat and tap «Apply changes» to continue.'
  next = patchBuildActivityStep(next, 'apply', { status: 'warning', description: applyDesc })
  return {
    ...next,
    status: 'warning',
  }
}

export function cancelBuildActivity(
  activity: BuildActivity,
  lang: 'es' | 'en',
  reason?: 'github_gate' | 'user_stop' | 'error',
): BuildActivity {
  const message =
    reason === 'github_gate'
      ? lang === 'es'
        ? 'Pausado — elegí cómo conectar GitHub o seguí en preview.'
        : 'Paused — choose how to connect GitHub or continue in preview.'
      : reason === 'user_stop'
        ? lang === 'es'
          ? 'Frenaste la construcción.'
          : 'You stopped building.'
        : lang === 'es'
          ? 'Se interrumpió este paso.'
          : 'This step was interrupted.'

  let next = activity
  for (const s of next.steps) {
    if (s.status === 'running') {
      next = patchBuildActivityStep(next, s.id as BuildStepId, { status: 'warning', description: message })
    }
  }
  return {
    ...next,
    status: 'cancelled',
    completedAt: new Date().toISOString(),
  }
}

export function finishBuildActivity(
  activity: BuildActivity,
  opts: {
    versionId?: string
    relatedChanges?: StudioChange[]
    advancedDetails?: string[]
    failed?: boolean
  },
): BuildActivity {
  let next = activity
  for (const id of BUILD_STEP_IDS) {
    const s = next.steps.find((x) => x.id === id)
    if (s && s.status !== 'done' && s.status !== 'failed') {
      next = patchBuildActivityStep(next, id, { status: id === 'ready' && opts.failed ? 'failed' : 'done' })
    }
  }
  return {
    ...next,
    status: opts.failed ? 'failed' : 'done',
    completedAt: new Date().toISOString(),
    relatedVersionId: opts.versionId,
    relatedChanges: opts.relatedChanges,
    advancedDetails: opts.advancedDetails,
  }
}

export function planActivityDescriptions(
  plan: BuildPlan,
  ctx: BuildContext,
  lang: 'es' | 'en',
): { plan: string; apply: string } {
  const name = ctx.buildName
  switch (plan.intent) {
    case 'improve_current_page_professionally':
      return lang === 'es'
        ? {
            plan: 'Mejorando hero, CTA, espaciado, cards y copy.',
            apply: 'Actualizando estructura y contenido de la página.',
          }
        : {
            plan: 'Improving hero, CTA, spacing, cards and copy.',
            apply: 'Updating page structure and content.',
          }
    case 'improve_design':
      return lang === 'es'
        ? {
            plan: `Voy a mejorar el diseño de ${name}: hero, espaciado, CTA, cards y tipografía.`,
            apply: 'Actualizando landing, estilos premium y jerarquía visual.',
          }
        : {
            plan: `I'll improve ${name}'s design: hero, spacing, CTA, cards, and typography.`,
            apply: 'Updating landing, premium styles, and visual hierarchy.',
          }
    case 'improve_screen_design':
      return lang === 'es'
        ? {
            plan: `Voy a pulir el diseño de la pantalla ${plan.screen ?? 'principal'}.`,
            apply: `Mejorando layout y estilos de ${plan.screen ?? 'home'}.`,
          }
        : {
            plan: `I'll polish the ${plan.screen ?? 'main'} screen design.`,
            apply: `Improving ${plan.screen ?? 'home'} layout and styles.`,
          }
    case 'generate_mvp':
      return lang === 'es'
        ? { plan: `Armo la primera versión de ${name} según tu idea.`, apply: 'Creando pantallas, copy y configuración.' }
        : { plan: `Building the first version of ${name} from your idea.`, apply: 'Creating screens, copy, and config.' }
    default:
      return lang === 'es'
        ? { plan: 'Planifico los cambios concretos para tu producto.', apply: 'Aplicando cambios en el proyecto.' }
        : { plan: 'Planning concrete changes for your product.', apply: 'Applying project changes.' }
  }
}

export function understandActivityDescription(userPrompt: string, lang: 'es' | 'en', interpreted?: string): string {
  if (interpreted) return interpreted
  return lang === 'es'
    ? `Pediste: “${userPrompt.slice(0, 80)}${userPrompt.length > 80 ? '…' : ''}”`
    : `You asked: “${userPrompt.slice(0, 80)}${userPrompt.length > 80 ? '…' : ''}”`
}
