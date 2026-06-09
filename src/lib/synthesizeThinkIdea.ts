import type { ThinkIdeaDraft, ThinkMessage } from '../types/think'
import type { InputLanguage } from './detectLanguage'

export const EMPTY_IDEA_DRAFT: ThinkIdeaDraft = {
  targetUser: '',
  problem: '',
  solution: '',
  mvp: '',
}

function cleanSlot(value: string): string {
  return value.replace(/\s+/g, ' ').replace(/^["'`]+|["'`]+$/g, '').trim()
}

function isPushback(text: string): boolean {
  return /\b(no|nah|pero|sin embargo|no creo|no estoy de acuerdo|disagree|wrong|incorrecto|otra cosa|no es eso|me refería|me referia|en realidad)\b/i.test(
    text,
  )
}

function isAgreement(text: string): boolean {
  return /^(sí|si|exacto|correcto|dale|ok|okay|claro|eso|perfecto|yes|yep|right|correct)\b/i.test(
    text.trim(),
  )
}

function isUnsure(text: string): boolean {
  return /\b(no se|no sé|ni idea|no tengo|no lo se|not sure|don't know|idk)\b/i.test(text)
}

function isVagueStart(text: string): boolean {
  return /\b(quiero hacer algo|want to (build|make) something|hacer algo|algo|something)\b/i.test(
    text.toLowerCase(),
  )
}

function isGreeting(text: string): boolean {
  const normalized = text
    .trim()
    .toLowerCase()
    .replace(/[!?.¡¿]+$/g, '')
    .replace(/\s+/g, ' ')
  return /^(hola|hello|hi|hey|buenas|buen d[ií]a|buenos d[ií]as|good morning|good afternoon|good evening|qu[eé] tal|howdy|saludos|hey exist)$/.test(
    normalized,
  )
}

function pickLongest(current: string, candidate: string): string {
  const next = cleanSlot(candidate)
  if (!next) return current
  if (!current) return next
  return next.length >= current.length * 0.6 ? next : current
}

function extractTarget(text: string): string {
  const patterns = [
    /(?:para|for)\s+(?:los\s+|las\s+|el\s+|la\s+)?([^.?!\n,]{4,60})/i,
    /\b(freelancers?|estudiantes?|emprendedores?|pymes?|restaurantes?|developers?|devs|founders?|padres|médicos?|medicos?|abogados?|diseñadores?|disenadores?|agencias?|equipos?\s+de\s+\w+)/i,
    /(?:usuario|user|cliente|customer)(?:s)?\s+(?:son|is|would be)\s+([^.?!\n]{4,60})/i,
  ]
  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match?.[1]) return cleanSlot(match[1])
    if (match?.[0] && !match[1]) return cleanSlot(match[0])
  }
  return ''
}

function extractProblem(text: string): string {
  const patterns = [
    /(?:problema|pain|dolor|frustraci[oó]n|frustration)(?:\s+es|:)?\s*([^.?!\n]{8,120})/i,
    /(?:les?\s+)?(?:cuesta|tarda|pierde|pierden|odian|molesta|frustra)\s+([^.?!\n]{8,120})/i,
    /(?:cuando|when)\s+([^.?!\n]{8,120})/i,
  ]
  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match?.[1]) return cleanSlot(match[1])
  }
  if (/\b(frustr|problema|dolor|tarda|pierde|difícil|dificil|molest|odio)\b/i.test(text)) {
    return cleanSlot(text)
  }
  return ''
}

function extractSolution(text: string): string {
  const patterns = [
    /(?:sería|seria|would be|es|is)\s+(?:una?\s+)?(app|herramienta|tool|plataforma|platform|saas|marketplace|servicio|service)(?:\s+que\s+([^.?!\n]{8,120}))?/i,
    /(?:quiero|want to)\s+(?:hacer|crear|build|make)\s+([^.?!\n]{8,120})/i,
    /(?:la idea es|the idea is)\s+([^.?!\n]{8,120})/i,
  ]
  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match?.[2]) return cleanSlot(match[2])
    if (match?.[1] && !/^(app|herramienta|tool)$/i.test(match[1])) return cleanSlot(match[1])
  }
  return ''
}

function extractMvp(text: string): string {
  const patterns = [
    /(?:v1|mvp|versión mínima|version minima|primera versión|first version)(?:\s+sería|\s+would be|:)?\s*([^.?!\n]{8,120})/i,
    /(?:lo mínimo|the minimum|shippear|ship)\s+([^.?!\n]{8,120})/i,
  ]
  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match?.[1]) return cleanSlot(match[1])
  }
  return ''
}

export function extractIdeaDraftFromTurns(turns: string[], previous: ThinkIdeaDraft = EMPTY_IDEA_DRAFT): ThinkIdeaDraft {
  const draft = { ...previous }
  const latest = turns[turns.length - 1] ?? ''
  const allText = turns.join('\n')

  if (isPushback(latest)) {
    if (/\b(usuario|user|para|for|freelancer|estudiante)\b/i.test(latest)) {
      draft.targetUser = extractTarget(latest) || draft.targetUser
    }
    if (/\b(problema|dolor|frustr|pain)\b/i.test(latest)) {
      draft.problem = extractProblem(latest) || latest.trim()
    }
    return draft
  }

  const target = extractTarget(latest) || extractTarget(allText)
  const problem = extractProblem(latest) || extractProblem(allText)
  const solution = extractSolution(latest) || extractSolution(allText)
  const mvp = extractMvp(latest) || extractMvp(allText)

  draft.targetUser = pickLongest(draft.targetUser, target)
  draft.problem = pickLongest(draft.problem, problem)
  draft.solution = pickLongest(draft.solution, solution)
  draft.mvp = pickLongest(draft.mvp, mvp)

  if (!draft.solution && turns.length >= 2 && !isVagueStart(latest) && latest.length > 20) {
    draft.solution = pickLongest(draft.solution, latest)
  }

  return draft
}

export function missingIdeaSlots(draft: ThinkIdeaDraft): Array<keyof ThinkIdeaDraft> {
  const missing: Array<keyof ThinkIdeaDraft> = []
  if (!draft.targetUser) missing.push('targetUser')
  if (!draft.problem) missing.push('problem')
  if (!draft.solution) missing.push('solution')
  return missing
}

export function formatRefinedIdea(draft: ThinkIdeaDraft, lang: InputLanguage): string {
  const filled = [draft.targetUser, draft.problem, draft.solution].filter(Boolean).length
  if (filled < 2) return ''

  if (lang === 'es') {
    const who = draft.targetUser || 'un usuario concreto'
    const pain = draft.problem || 'un problema específico'
    const how = draft.solution ? ` mediante ${draft.solution}` : ''
    const mvp = draft.mvp ? ` La v1: ${draft.mvp}.` : ''
    return `Una herramienta para ${who} que ataca ${pain}${how}.${mvp}`.trim()
  }

  const who = draft.targetUser || 'a specific user'
  const pain = draft.problem || 'a specific problem'
  const how = draft.solution ? ` by ${draft.solution}` : ''
  const mvp = draft.mvp ? ` V1: ${draft.mvp}.` : ''
  return `A tool for ${who} that solves ${pain}${how}.${mvp}`.trim()
}

function mirrorLine(draft: ThinkIdeaDraft, lang: InputLanguage): string {
  const parts: string[] = []
  if (draft.targetUser) {
    parts.push(lang === 'es' ? `para ${draft.targetUser}` : `for ${draft.targetUser}`)
  }
  if (draft.problem) {
    parts.push(lang === 'es' ? `el dolor es ${draft.problem}` : `the pain is ${draft.problem}`)
  }
  if (draft.solution) {
    parts.push(lang === 'es' ? `la solución sería ${draft.solution}` : `the solution would be ${draft.solution}`)
  }
  if (!parts.length) return ''

  return lang === 'es'
    ? `Voy armando esto: ${parts.join(', ')}.`
    : `Here's what I'm piecing together: ${parts.join(', ')}.`
}

function questionForSlot(slot: keyof ThinkIdeaDraft, lang: InputLanguage): string {
  const questions: Record<keyof ThinkIdeaDraft, Record<InputLanguage, string>> = {
    targetUser: {
      es: '¿Para quién es, concretamente? Una persona o grupo chico — no "todo el mundo".',
      en: 'Who is it for, specifically? One person or a small group — not "everyone".',
    },
    problem: {
      es: '¿Qué les pasa hoy que les frustra o les hace perder tiempo/plata?',
      en: 'What happens to them today that frustrates them or costs time/money?',
    },
    solution: {
      es: '¿Qué haría tu producto en una frase? ¿Qué cambia en su día a día?',
      en: 'What would your product do in one sentence? What changes in their day?',
    },
    mvp: {
      es: 'Si tuvieras 7 días, ¿cuál es la versión más chica que un humano real podría probar?',
      en: "If you had 7 days, what's the smallest version a real human could try?",
    },
  }
  return questions[slot][lang]
}

export function isIdeaBuildReady(draft: ThinkIdeaDraft, turns: string[]): boolean {
  const substantive = turns.filter((t) => t.trim().length > 12 && !isVagueStart(t))
  return (
    Boolean(draft.targetUser && draft.problem && draft.solution) &&
    substantive.length >= 2 &&
    formatRefinedIdea(draft, 'es').length > 40
  )
}

export function conversationalThinkReply(
  input: string,
  history: ThinkMessage[],
  draft: ThinkIdeaDraft,
  lang: InputLanguage,
): string {
  const turns = [...history.filter((m) => m.role === 'user').map((m) => m.content), input]
  const turn = turns.length
  const missing = missingIdeaSlots(draft)
  const mirror = mirrorLine(draft, lang)

  if (isPushback(input)) {
    return lang === 'es'
      ? `${mirror ? `${mirror}\n\n` : ''}Entiendo — corrijamos. ¿Qué parte no va? Contame tu versión y la actualizo.`
      : `${mirror ? `${mirror}\n\n` : ''}Got it — let's fix that. What part is off? Tell me your version and I'll update it.`
  }

  if (isAgreement(input) && missing.length <= 1) {
    const summary = formatRefinedIdea(draft, lang)
    return lang === 'es'
      ? `Perfecto. Hasta ahora la idea es:\n\n${summary}\n\n¿Algo que cambiarías antes de guardarla o pasarla a Build?`
      : `Perfect. So far the idea is:\n\n${summary}\n\nAnything you'd change before saving or turning it into a Build?`
  }

  if (turn === 1) {
    if (isGreeting(input)) {
      return lang === 'es'
        ? `Hola. ¿Qué vas a hacer existir hoy?\n\nPuede ser una idea a medias, un problema que viste, o algo que te ronda la cabeza.`
        : `Hey. What are you going to make exist today?\n\nCould be half an idea, a problem you noticed, or something that's been on your mind.`
    }
    if (isUnsure(input) || isVagueStart(input)) {
      return lang === 'es'
        ? `Dale. No hace falta tenerla clara — la vamos construyendo juntos.\n\n¿Para quién sería y qué les molesta hoy que te haga pensar "esto debería existir"?`
        : `Alright. You don't need it clear yet — we'll build it together.\n\nWho is it for, and what bothers them today that makes you think "this should exist"?`
    }
    const next = missing[0] ?? 'solution'
    return lang === 'es'
      ? `Interesante.${mirror ? ` ${mirror}` : ''}\n\n${questionForSlot(next, lang)}`
      : `Interesting.${mirror ? ` ${mirror}` : ''}\n\n${questionForSlot(next, lang)}`
  }

  if (missing.length > 0) {
    const next = missing[0]
    return lang === 'es'
      ? `${mirror}\n\n${questionForSlot(next, lang)}`
      : `${mirror}\n\n${questionForSlot(next, lang)}`
  }

  if (!draft.mvp) {
    return lang === 'es'
      ? `${mirror}\n\n${questionForSlot('mvp', lang)}`
      : `${mirror}\n\n${questionForSlot('mvp', lang)}`
  }

  const summary = formatRefinedIdea(draft, lang)
  return lang === 'es'
    ? `Creo que ya tenemos algo sólido:\n\n${summary}\n\n¿Te cierra así o querés ajustar algo?`
    : `I think we have something solid:\n\n${summary}\n\nDoes this land, or do you want to tweak something?`
}

export function buildThinkResponseFromConversation(
  input: string,
  history: ThinkMessage[],
  lang: InputLanguage,
): {
  critique: string
  refinedIdea: string
  ideaDraft: ThinkIdeaDraft
  buildReady: boolean
} {
  const turns = [...history.filter((m) => m.role === 'user').map((m) => m.content), input]
  const lastDraft =
    [...history].reverse().find((m) => m.role === 'exist' && m.response?.ideaDraft)?.response
      ?.ideaDraft ?? EMPTY_IDEA_DRAFT
  const ideaDraft = extractIdeaDraftFromTurns(turns, lastDraft)
  const refinedIdea = formatRefinedIdea(ideaDraft, lang)
  const critique = conversationalThinkReply(input, history, ideaDraft, lang)
  const buildReady = isIdeaBuildReady(ideaDraft, turns)

  return { critique, refinedIdea, ideaDraft, buildReady }
}
