import type { BuildPlan } from '../buildEngine/types'
import type { BuilderContext } from './types'
import { briefContextLine } from './productBrain'
import type { BuilderActivityStep } from './types'

export function buildActivitySteps(
  context: BuilderContext,
  intent: string,
  lang: 'es' | 'en',
  targetScreen?: string,
): BuilderActivityStep[] {
  const briefLine = briefContextLine(context.productBrief, lang)
  const targetLabel =
    targetScreen === 'home'
      ? lang === 'es'
        ? 'la landing actual'
        : 'the current landing'
      : lang === 'es'
        ? `la pantalla ${targetScreen}`
        : `the ${targetScreen} screen`

  const planDetail = planDetailForIntent(intent, lang)

  return [
    {
      id: 'understand',
      label: lang === 'es' ? 'Entendiendo pedido' : 'Understanding request',
      description: understandLine(intent, lang, targetLabel),
    },
    {
      id: 'context',
      label: lang === 'es' ? 'Leyendo contexto' : 'Reading context',
      description: briefLine,
    },
    {
      id: 'plan',
      label: lang === 'es' ? 'Planificando cambios' : 'Planning changes',
      description: planDetail,
    },
    {
      id: 'apply',
      label: lang === 'es' ? 'Aplicando cambios' : 'Applying changes',
      description: applyLine(intent, lang, targetLabel),
    },
    {
      id: 'preview',
      label: lang === 'es' ? 'Actualizando preview' : 'Updating preview',
      description: lang === 'es' ? 'La vista previa ya refleja los cambios.' : 'The preview now reflects the changes.',
    },
    {
      id: 'version',
      label: lang === 'es' ? 'Guardando versión' : 'Saving version',
      description: lang === 'es' ? 'Creando una versión a la que podés volver.' : 'Creating a version you can roll back to.',
    },
  ]
}

function understandLine(intent: string, lang: 'es' | 'en', target: string): string {
  if (intent === 'improve_current_page_professionally') {
    return lang === 'es' ? `Voy a mejorar ${target}.` : `I'll improve ${target}.`
  }
  if (intent === 'add_interactive_background') {
    return lang === 'es' ? `Voy a agregar un fondo interactivo en ${target}.` : `I'll add an interactive background on ${target}.`
  }
  if (intent === 'generate_mvp') {
    return lang === 'es' ? 'Voy a generar el MVP del producto.' : "I'll generate the product MVP."
  }
  return lang === 'es' ? 'Interpretando lo que querés lograr.' : 'Interpreting what you want to achieve.'
}

function planDetailForIntent(intent: string, lang: 'es' | 'en'): string {
  if (intent === 'improve_current_page_professionally') {
    return lang === 'es' ? 'Hero, CTA, secciones, copy, cards y fondo.' : 'Hero, CTA, sections, copy, cards, and background.'
  }
  if (intent === 'add_interactive_background') {
    return lang === 'es' ? 'Grid sutil, glow azul y contraste premium.' : 'Subtle grid, blue glow, and premium contrast.'
  }
  if (intent === 'generate_mvp') {
    return lang === 'es' ? 'Pantallas core según el tipo de producto.' : 'Core screens based on product type.'
  }
  return lang === 'es' ? 'Definiendo qué partes del producto tocar.' : 'Deciding which product areas to update.'
}

function applyLine(intent: string, lang: 'es' | 'en', target: string): string {
  if (intent === 'generate_mvp') {
    return lang === 'es' ? 'Generando archivos y configuración del MVP.' : 'Generating MVP files and configuration.'
  }
  return lang === 'es' ? `Actualizando ${target}.` : `Updating ${target}.`
}

export function planSummaryFromContext(plan: BuildPlan, context: BuilderContext): string {
  if (plan.summary) return plan.summary
  const lang = plan.language
  if (plan.intent === 'improve_current_page_professionally') {
    return lang === 'es'
      ? `Entendido. Voy a mejorar la página actual de ${context.buildName} para que se vea más profesional: hero, copy, CTA, secciones, cards y espaciado.`
      : `Got it. I'll improve ${context.buildName}'s current page to look more professional: hero, copy, CTA, sections, cards, and spacing.`
  }
  if (plan.intent === 'add_interactive_background') {
    return lang === 'es'
      ? 'Listo. Voy a agregar un fondo interactivo premium con grid sutil, glow azul y mejor contraste.'
      : "I'll add a premium interactive background with a subtle grid, blue glow, and better contrast."
  }
  return plan.title
}
