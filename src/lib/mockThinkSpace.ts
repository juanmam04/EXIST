import type { ThinkMode, ThinkResponse } from '../types/think'
import { detectInputLanguage, type InputLanguage } from './detectLanguage'

const MODE_PROMPTS: Record<ThinkMode, string> = {
  bigIdea: 'I need a big idea',
  improve: 'Improve this idea',
  compare: 'Compare ideas',
  killAssumptions: 'Kill weak assumptions',
  firstUsers: 'Find first users',
  toBuild: 'Turn this into a Build',
}

export function getThinkModePrompt(mode: ThinkMode): string {
  return MODE_PROMPTS[mode]
}

export const THINK_MODES: { id: ThinkMode; label: string }[] = [
  { id: 'bigIdea', label: 'I need a big idea' },
  { id: 'improve', label: 'Improve this idea' },
  { id: 'compare', label: 'Compare ideas' },
  { id: 'killAssumptions', label: 'Kill weak assumptions' },
  { id: 'firstUsers', label: 'Find first users' },
  { id: 'toBuild', label: 'Turn this into a Build' },
]

function critiqueFor(input: string, lang: InputLanguage): string {
  const lower = input.toLowerCase()

  const wantsVagueIdea =
    /\b(revolucionari|gran idea|big idea|next big|disruptiv|game.?chang|million.?dollar|billion)\b/i.test(
      lower,
    ) ||
    /\b(quiero una idea|give me an idea|need an idea|dame una idea)\b/i.test(lower)

  if (wantsVagueIdea) {
    return lang === 'es'
      ? 'Pedir una idea "revolucionaria" sin contexto no lleva a ningún lado. EXIST no inventa ideas de la nada — las afila. Cuéntame un sector que conozcas, un problema que hayas vivido, o un tipo de usuario al que puedas llegar esta semana.'
      : 'Asking for a "revolutionary" idea without context goes nowhere. EXIST does not invent ideas from thin air — it sharpens them. Tell me a sector you know, a problem you have lived, or a user type you can reach this week.'
  }

  if (lower.includes('habit') || lower.includes('hábito')) {
    return lang === 'es'
      ? 'Esto es demasiado genérico. Las apps de hábitos fallan porque la motivación cae. Elige un caso doloroso e identitario: founders que shippean a diario, estudiantes preparando exámenes, o principiantes en el gym midiendo progreso visible.'
      : 'This is too generic. Habit apps fail because motivation drops. Pick one painful identity-based use case: founders shipping daily, students preparing exams, or gym beginners tracking visible progress.'
  }

  if (lower.includes('ai') || lower.includes('chatbot') || lower.includes('ia')) {
    return lang === 'es'
      ? 'Otro wrapper de IA no es una ventaja competitiva. ¿Qué flujo de trabajo dominas de punta a punta que un chatbot genérico no puede reemplazar?'
      : 'Another AI wrapper is not a moat. What workflow do you own end-to-end that a general chatbot cannot replace?'
  }

  if (lower.includes('marketplace') || lower.includes('platform') || lower.includes('plataforma')) {
    return lang === 'es'
      ? 'Los marketplaces mueren en el arranque en frío. ¿Qué lado vas a forzar primero — oferta o demanda — y cómo consigues 10 manualmente?'
      : 'Marketplaces die on cold start. Which side will you force first — supply or demand — and how will you get 10 of them manually?'
  }

  return lang === 'es'
    ? 'La idea sigue siendo amplia. Acótala a un usuario, un momento doloroso y un resultado por el que pagarían o lo usarían a diario.'
    : 'The idea is still broad. Narrow to one user, one painful moment, and one outcome they would pay for or use daily.'
}

function angleFor(mode: ThinkMode, lang: InputLanguage): string {
  if (mode === 'firstUsers') {
    return lang === 'es'
      ? 'Empieza con 5 personas que ya se quejan de este problema en público. Escríbeles con una pregunta concreta, no un pitch.'
      : 'Start with 5 people who already complain about this problem in public. DM them with a specific question, not a pitch.'
  }
  if (mode === 'compare') {
    return lang === 'es'
      ? 'Compara por: velocidad al primer valor, ventaja de distribución y qué puedes shippear en 7 días — no por cantidad de features.'
      : 'Compare on: speed to first value, distribution advantage, and what you can ship in 7 days — not feature count.'
  }
  return lang === 'es'
    ? 'Elige el wedge donde puedas shippear algo útil en una semana y aprender con uso real.'
    : 'Pick the wedge where you can ship something useful in one week and learn from real usage.'
}

function assumptionsFor(lang: InputLanguage): string[] {
  return lang === 'es'
    ? [
        'Los usuarios cambiarán su comportamiento sin un disparador fuerte',
        'El problema duele lo suficiente como para resolverlo repetidamente',
        'Puedes llegar a los primeros usuarios sin ads de pago',
      ]
    : [
        'Users will change behavior without a strong trigger',
        'The problem is painful enough to solve repeatedly',
        'You can reach first users without paid ads',
      ]
}

function nextQuestionFor(mode: ThinkMode, lang: InputLanguage): string {
  if (mode === 'toBuild') {
    return lang === 'es'
      ? '¿Cuál es la versión más pequeña que un usuario real podría probar esta semana?'
      : 'What is the smallest version a real user could try this week?'
  }
  return lang === 'es'
    ? '¿Qué usuario quieres "ownear" — y qué hace en los primeros 60 segundos?'
    : 'Which user do you want to own — and what do they do in the first 60 seconds?'
}

function refinedIdeaFor(input: string, lang: InputLanguage): string {
  const trimmed = input.trim()
  return lang === 'es'
    ? `${trimmed} — enfocado en un usuario, un momento doloroso y un resultado semanal.`
    : `${trimmed} — focused on one user, one painful moment, one weekly outcome.`
}

export function mockThinkResponse(
  input: string,
  mode: ThinkMode,
  lang: InputLanguage = detectInputLanguage(input),
): ThinkResponse {
  const critique = critiqueFor(input, lang)
  const buildReady = mode === 'toBuild' || input.length > 20

  return {
    critique,
    betterAngle: angleFor(mode, lang),
    weakAssumptions: assumptionsFor(lang),
    nextQuestion: nextQuestionFor(mode, lang),
    buildReady,
    refinedIdea: refinedIdeaFor(input, lang),
    language: lang,
  }
}
