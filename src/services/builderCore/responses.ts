import type { BuildPlan } from '../buildEngine/types'
import type { EngineApplyResult } from '../buildEngine/types'
import type { BuilderContext } from './types'

export function buildAppliedAssistantMessage(
  plan: BuildPlan,
  context: BuilderContext,
  applyResult: EngineApplyResult,
  versionNumber?: number,
): string {
  const lang = plan.language
  const bullets = appliedBullets(plan, applyResult, lang)
  const versionLine =
    versionNumber != null
      ? lang === 'es'
        ? `Guardé la versión v${versionNumber}.`
        : `Saved version v${versionNumber}.`
      : ''

  const gitLine = gitStatusLine(context, lang)

  if (plan.intent === 'improve_current_page_professionally') {
    return [
      lang === 'es'
        ? `Listo. Mejoré la landing de ${context.buildName} para que se sienta más profesional y menos genérica.`
        : `Done. I improved ${context.buildName}'s landing to feel more professional and less generic.`,
      '',
      lang === 'es' ? 'Cambios:' : 'Changes:',
      ...bullets.map((b) => `• ${b}`),
      '',
      lang === 'es' ? 'Estado:' : 'Status:',
      lang === 'es' ? 'Preview actualizada.' : 'Preview updated.',
      gitLine,
      versionLine,
    ]
      .filter(Boolean)
      .join('\n')
  }

  if (plan.intent === 'add_interactive_background') {
    return [
      lang === 'es'
        ? 'Listo. Agregué un fondo interactivo premium con grid sutil, glow azul y mejor contraste.'
        : 'Done. Added a premium interactive background with subtle grid, blue glow, and better contrast.',
      '',
      ...bullets.map((b) => `• ${b}`),
      versionLine,
      gitLine,
    ]
      .filter(Boolean)
      .join('\n')
  }

  if (plan.intent === 'generate_mvp') {
    return [
      lang === 'es'
        ? `Listo. Generé el MVP de ${context.buildName} con pantallas específicas para ${context.productBrief.productCategory.replace('_', ' ')}.`
        : `Done. Generated ${context.buildName}'s MVP with screens for ${context.productBrief.productCategory.replace('_', ' ')}.`,
      '',
      ...bullets.slice(0, 4).map((b) => `• ${b}`),
      versionLine,
      gitLine,
    ]
      .filter(Boolean)
      .join('\n')
  }

  return [plan.summary || plan.title, versionLine, gitLine].filter(Boolean).join('\n')
}

function appliedBullets(plan: BuildPlan, result: EngineApplyResult, lang: 'es' | 'en'): string[] {
  if (plan.intent === 'improve_current_page_professionally') {
    return lang === 'es'
      ? [
          'Reescribí el hero con una propuesta más clara.',
          'Mejoré el CTA principal.',
          'Agregué secciones específicas para clientes y dueños.',
          'Ajusté espaciado, jerarquía y cards.',
        ]
      : [
          'Rewrote the hero with a clearer value proposition.',
          'Improved the primary CTA.',
          'Added product-specific sections.',
          'Adjusted spacing, hierarchy, and cards.',
        ]
  }
  if (plan.intent === 'add_interactive_background') {
    return lang === 'es'
      ? ['Fondo oscuro premium con grid.', 'Glow azul suave.', 'Mejor contraste de lectura.']
      : ['Dark premium background with grid.', 'Soft blue glow.', 'Better reading contrast.']
  }
  return result.humanSummary.slice(0, 5)
}

function gitStatusLine(context: BuilderContext, lang: 'es' | 'en'): string {
  const connected = context.studio.githubConnection.connected
  if (!connected) {
    return lang === 'es'
      ? 'GitHub: estos cambios viven en la preview de EXIST. Para convertirlos en código real, conectá GitHub.'
      : 'GitHub: these changes live in EXIST preview. Connect GitHub to turn them into real code.'
  }
  return lang === 'es' ? 'GitHub: cambios sin sincronizar.' : 'GitHub: changes unsynced.'
}

export function buildProposedAssistantMessage(plan: BuildPlan, _context: BuilderContext): string {
  const lang = plan.language
  if (plan.intent === 'improve_current_page_professionally') {
    return lang === 'es'
      ? `Entendido. Voy a mejorar la página actual para que se vea más profesional. Voy a ajustar hero, CTA, copy, secciones, cards y espaciado.`
      : `Got it. I'll improve the current page to look more professional — hero, CTA, copy, sections, cards, and spacing.`
  }
  if (plan.intent === 'add_interactive_background') {
    return lang === 'es'
      ? 'Voy a agregar un fondo interactivo premium en la página actual.'
      : "I'll add a premium interactive background on the current page."
  }
  return plan.summary || plan.title
}
