export interface GenerationStage {
  id: string
  label: string
  detail: string
  outputs: string[]
}

export interface GenerationCopy {
  title: string
  subtitle: string
  previewLabel: string
  progressLabel: string
  timeEstimate: string
  tips: string[]
  stages: GenerationStage[]
  holdMessage: string
}

import { getAppLanguage } from '../../i18n'

export function isSpanishIdea(text: string): boolean {
  return /[áéíóúñ¿¡]|(\b(quiero|una|app|para|que|gente|con|en|de|la|el|los|las|hacer|crear|build|gastos|usuarios)\b)/i.test(
    text,
  )
}

export function getGenerationCopy(_idea: string): GenerationCopy {
  const lang = getAppLanguage()
  if (lang === 'es') return COPY.es
  return COPY.en
}

const COPY: Record<'es' | 'en', GenerationCopy> = {
  es: {
    title: 'Motor de ejecución',
    subtitle: 'Convirtiendo el caos en un plan que puedes construir',
    previewLabel: 'Salida en vivo',
    progressLabel: 'Armando tu workspace',
    timeEstimate: 'Suele tardar 60–90 segundos',
    holdMessage: 'Últimos detalles — ya casi…',
    tips: [
      'Una idea clara hoy vale más que diez el viernes.',
      'V1 no es la versión pobre. Es la versión enfocada.',
      'Si no puedes explicarlo en una frase, todavía es ruido.',
      'El alcance es una ventaja. Protege tu foco.',
      'Build sessions > documentos que nadie abre.',
    ],
    stages: [
      {
        id: 'idea',
        label: 'Idea',
        detail: 'Leyendo tu idea sin filtros de consultor…',
        outputs: ['→ Capturando la idea original', '→ Buscando el núcleo real'],
      },
      {
        id: 'scope',
        label: 'Scope',
        detail: 'Cortando lo que no va en V1…',
        outputs: ['→ V1 = lo mínimo que vale la pena', '→ Later = sí, pero no ahora', '→ Killed = fuera'],
      },
      {
        id: 'sessions',
        label: 'Sessions',
        detail: 'Armando sesiones de build concretas…',
        outputs: ['→ Session 01: primer hito', '→ Session 02: acción principal', '→ Qué NO construir en cada una'],
      },
      {
        id: 'pack',
        label: 'Build Pack',
        detail: 'Empaquetando instrucciones para tu AI builder…',
        outputs: ['→ Contexto del proyecto', '→ Primera instrucción lista para pegar', '→ Checklist de pruebas'],
      },
      {
        id: 'launch',
        label: 'Launch',
        detail: 'Definiendo cómo sale al mundo…',
        outputs: ['→ Posicionamiento', '→ Primer post de lanzamiento', '→ Primeros usuarios'],
      },
      {
        id: 'finish',
        label: 'Exist',
        detail: 'Cerrando el sistema de ejecución…',
        outputs: ['→ Objetivo actual', '→ Próxima acción', '→ Blockers detectados'],
      },
    ],
  },
  en: {
    title: 'Execution engine',
    subtitle: 'Turning messy input into something you can ship',
    previewLabel: 'Live output',
    progressLabel: 'Building your workspace',
    timeEstimate: 'Usually takes 60–90 seconds',
    holdMessage: 'Final polish — almost there…',
    tips: [
      'One clear idea today beats ten vague ones on Friday.',
      'V1 is not the cheap version. It is the focused version.',
      'If you cannot explain it in one sentence, it is still noise.',
      'Scope is a feature. Protect your focus.',
      'Build sessions beat docs nobody opens.',
    ],
    stages: [
      {
        id: 'idea',
        label: 'Idea',
        detail: 'Reading your idea — no consultant filters…',
        outputs: ['→ Capturing the raw idea', '→ Finding the real core'],
      },
      {
        id: 'scope',
        label: 'Scope',
        detail: 'Cutting what does not belong in V1…',
        outputs: ['→ V1 = smallest version worth building', '→ Later = yes, not now', '→ Killed = out'],
      },
      {
        id: 'sessions',
        label: 'Sessions',
        detail: 'Structuring concrete build sessions…',
        outputs: ['→ Session 01: first milestone', '→ Session 02: core action', '→ What NOT to build each time'],
      },
      {
        id: 'pack',
        label: 'Build Pack',
        detail: 'Packaging instructions for your AI builder…',
        outputs: ['→ Project context', '→ First paste-ready instruction', '→ Testing checklist'],
      },
      {
        id: 'launch',
        label: 'Launch',
        detail: 'Planning how this goes live…',
        outputs: ['→ Positioning', '→ First launch post', '→ First users plan'],
      },
      {
        id: 'finish',
        label: 'Exist',
        detail: 'Closing the execution system…',
        outputs: ['→ Current objective', '→ Next action', '→ Blockers flagged'],
      },
    ],
  },
}

/** ~12s per stage, caps before 100% until API completes */
export const STAGE_MS = 12_000
export const PROGRESS_CAP = 94
