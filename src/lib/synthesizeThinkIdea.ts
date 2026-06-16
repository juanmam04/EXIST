import type { ThinkIdeaDraft, ThinkMessage } from '../types/think'
import type { InputLanguage } from './detectLanguage'

export const EMPTY_IDEA_DRAFT: ThinkIdeaDraft = {
  targetUser: '',
  problem: '',
  insight: '',
  alternatives: '',
  solution: '',
  wedge: '',
  mvp: '',
  firstUsers: '',
}

type ExploreLayer = keyof ThinkIdeaDraft

const LAYER_ORDER: ExploreLayer[] = [
  'targetUser',
  'problem',
  'insight',
  'alternatives',
  'solution',
  'wedge',
  'mvp',
  'firstUsers',
]

function cleanSlot(value: string): string {
  return value.replace(/\s+/g, ' ').replace(/^["'`]+|["'`]+$/g, '').trim()
}

function isPushback(text: string): boolean {
  return /\b(no|nah|pero|sin embargo|no creo|no estoy de acuerdo|disagree|wrong|incorrecto|otra cosa|no es eso|me refer[ií]a|en realidad|te acab[oó] de decir|ya te dije|ya dije|te lo dije)\b/i.test(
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

function wantsAiToThink(text: string): boolean {
  return /\b(decime\s+vos|dime\s+(?:t[uú]|vos)|piensa\s+vos|vos\s+decime|pens[aá]\s+vos|you\s+tell\s+me|what\s+do\s+you\s+think|tu\s+qu[eé]\s+opin|decid[ií]\s+vos|dec[ií]melo\s+vos|que\s+opin[aá]s|qu[eé]\s+har[ií]as)\b/i.test(
    text,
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
  return next.length >= current.length * 0.55 ? next : current
}

function extractTarget(text: string): string {
  const patterns = [
    /(?:para|for)\s+(?:los\s+|las\s+|el\s+|la\s+)?([^.?!\n,]{4,80})/i,
    /\b(peluquer[ií]as?|barber[ií]as?|salons?|hair salons?|freelancers?|estudiantes?|emprendedores?|pymes?|restaurantes?|cl[ií]nicas?|developers?|devs|founders?|clientes?)\b/i,
    /(?:como|as)\s+(cliente|usuario|user|owner|dueñ[oa])\b/i,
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
    /(?:problema|pain|dolor|frustraci[oó]n)(?:\s+es|:)?\s*([^.?!\n]{8,160})/i,
    /(?:odian|odio|molesta|frustra|tarda|pierde|pierden|cuesta)\s+([^.?!\n]{8,160})/i,
    /(?:es\s+)?(?:re\s+)?(?:molesto|dif[ií]cil|un\s+desastre)\s+([^.?!\n]{8,160})/i,
  ]
  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match?.[1]) return cleanSlot(match[1])
  }
  if (/\b(reservar|agenda|turnos?|horarios?|llamar|esperar)\b/i.test(text) && text.length > 20) {
    const snippet = text.match(/[^.?!]{12,120}/)?.[0] ?? text
    return cleanSlot(snippet)
  }
  return ''
}

function extractAlternatives(text: string): string {
  const found: string[] = []
  const toolPatterns: [RegExp, string][] = [
    [/\bwhatsapp\b/i, 'WhatsApp'],
    [/\bexcel\b/i, 'Excel'],
    [/\bcuaderno\b/i, 'cuaderno'],
    [/\bpapel\b/i, 'papel y lapicera'],
    [/\bllamar(?:\s+por\s+tel[eé]fono)?\b/i, 'llamadas telefónicas'],
    [/\binstagram\b/i, 'Instagram DM'],
    [/\bcalendly\b/i, 'Calendly'],
    [/\bgoogle calendar\b/i, 'Google Calendar'],
    [/\bmanual(?:mente)?\b/i, 'proceso manual'],
    [/\bnada\b/i, 'nada estructurado'],
  ]
  for (const [pattern, label] of toolPatterns) {
    if (pattern.test(text)) found.push(label)
  }
  return found.length ? found.join(', ') : ''
}

function extractInsight(text: string): string {
  const patterns = [
    /(?:porque|por qué|why)\s+([^.?!\n]{12,160})/i,
    /(?:siempre|nunca|every time|each time)\s+([^.?!\n]{8,160})/i,
  ]
  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match?.[1]) return cleanSlot(match[1])
  }
  return ''
}

function extractSolution(text: string): string {
  const patterns = [
    /(?:sería|seria|would be|la idea es|the idea is)\s+([^.?!\n]{10,160})/i,
    /(?:app|herramienta|plataforma|sistema)\s+(?:que\s+)?([^.?!\n]{10,160})/i,
    /(?:quiero|want to)\s+(?:hacer|crear|build|make)\s+([^.?!\n]{10,160})/i,
  ]
  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match?.[1]) return cleanSlot(match[1])
  }
  return ''
}

function extractMvp(text: string): string {
  const patterns = [
    /(?:v1|mvp|versión mínima|primera versión|first version)(?:\s+sería|:)?\s*([^.?!\n]{8,160})/i,
    /(?:lo mínimo|shippear|ship)\s+([^.?!\n]{8,160})/i,
  ]
  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match?.[1]) return cleanSlot(match[1])
  }
  return ''
}

function extractFirstUsers(text: string): string {
  if (/\b(conozco|conocés|know \d|3 personas|tres personas|amigos?|contactos?)\b/i.test(text)) {
    return cleanSlot(text)
  }
  return ''
}

export function extractIdeaDraftFromTurns(
  turns: string[],
  previous: ThinkIdeaDraft = EMPTY_IDEA_DRAFT,
): ThinkIdeaDraft {
  const draft = { ...previous }
  const latest = turns[turns.length - 1] ?? ''

  for (const turn of turns) {
    draft.targetUser = pickLongest(draft.targetUser, extractTarget(turn))
    draft.problem = pickLongest(draft.problem, extractProblem(turn))
    draft.insight = pickLongest(draft.insight, extractInsight(turn))
    draft.alternatives = pickLongest(draft.alternatives, extractAlternatives(turn))
    draft.solution = pickLongest(draft.solution, extractSolution(turn))
    draft.mvp = pickLongest(draft.mvp, extractMvp(turn))
    draft.firstUsers = pickLongest(draft.firstUsers, extractFirstUsers(turn))
  }

  if (!draft.solution && turns.length >= 2 && !isVagueStart(latest) && latest.length > 24) {
    draft.solution = pickLongest(draft.solution, latest)
  }

  if (isPushback(latest) && draft.problem && !draft.wedge) {
    draft.wedge = pickLongest(draft.wedge, `Enfoque corregido: ${draft.problem}`)
  }

  return draft
}

export function nextExploreLayer(draft: ThinkIdeaDraft): ExploreLayer | null {
  for (const layer of LAYER_ORDER) {
    if (!draft[layer]?.trim()) return layer
  }
  return null
}

export function formatRefinedIdea(draft: ThinkIdeaDraft, lang: InputLanguage): string {
  const core = [draft.targetUser, draft.problem, draft.solution].filter(Boolean).length
  if (core < 2) return ''

  if (lang === 'es') {
    const parts = [
      draft.targetUser && `Para ${draft.targetUser}`,
      draft.problem && `que hoy ${draft.problem}`,
      draft.solution && `— la idea es ${draft.solution}`,
      draft.wedge && `(${draft.wedge})`,
      draft.mvp && `V1: ${draft.mvp}.`,
    ].filter(Boolean)
    return parts.join(', ').replace(', —', ' —')
  }

  const parts = [
    draft.targetUser && `For ${draft.targetUser}`,
    draft.problem && `who today ${draft.problem}`,
    draft.solution && `— the idea is ${draft.solution}`,
    draft.wedge && `(${draft.wedge})`,
    draft.mvp && `V1: ${draft.mvp}.`,
  ].filter(Boolean)
  return parts.join(', ').replace(', —', ' —')
}

function reflectBack(draft: ThinkIdeaDraft, lang: InputLanguage): string {
  const bits: string[] = []
  if (draft.targetUser) bits.push(lang === 'es' ? `hablás de ${draft.targetUser}` : `you're talking about ${draft.targetUser}`)
  if (draft.problem) bits.push(lang === 'es' ? `el dolor es ${draft.problem}` : `the pain is ${draft.problem}`)
  if (draft.alternatives) bits.push(lang === 'es' ? `hoy usan ${draft.alternatives}` : `today they use ${draft.alternatives}`)
  if (!bits.length) return ''
  return lang === 'es' ? `Entiendo: ${bits.join(', ')}.` : `Got it: ${bits.join(', ')}.`
}

function askedQuestions(history: ThinkMessage[]): Set<string> {
  const asked = new Set<string>()
  for (const msg of history) {
    if (msg.role === 'exist') {
      const q = msg.response?.nextQuestion?.trim()
      if (q) asked.add(q.toLowerCase())
    }
  }
  return asked
}

function pickFreshQuestion(
  layer: ExploreLayer,
  lang: InputLanguage,
  alreadyAsked: Set<string>,
): string {
  const primary = DEEP_QUESTIONS[layer][lang]
  if (!alreadyAsked.has(primary.toLowerCase())) return primary

  const fallbacks: Record<ExploreLayer, Record<InputLanguage, string[]>> = {
    targetUser: {
      es: ['¿Quién sufre esto más seguido — el cliente o el dueño del negocio?'],
      en: ['Who suffers this most often — the customer or the business owner?'],
    },
    problem: {
      es: ['¿En qué momento del día o de la semana duele más?'],
      en: ['What moment of the day or week hurts most?'],
    },
    insight: {
      es: ['¿Por qué los incumbentes no lo resolvieron bien?'],
      en: ['Why haven\'t incumbents solved this well?'],
    },
    alternatives: {
      es: ['¿Qué herramienta usan hoy aunque sea un desastre?'],
      en: ['What tool do they use today even if it\'s a mess?'],
    },
    solution: {
      es: ['¿Cuál sería el resultado concreto para el usuario en 10 segundos?'],
      en: ['What\'s the concrete outcome for the user in 10 seconds?'],
    },
    wedge: {
      es: ['¿Qué harías 10x mejor que Calendly/WhatsApp para ESTE nicho?'],
      en: ['What would you do 10x better than Calendly/WhatsApp for THIS niche?'],
    },
    mvp: {
      es: ['¿Cuál es la única acción que tiene que funcionar en la V1?'],
      en: ['What\'s the one action that must work in V1?'],
    },
    firstUsers: {
      es: ['¿Tenés acceso directo a 3 negocios o clientes que ya vivan esto?'],
      en: ['Do you have direct access to 3 businesses or customers living this?'],
    },
  }

  for (const alt of fallbacks[layer][lang]) {
    if (!alreadyAsked.has(alt.toLowerCase())) return alt
  }
  return ''
}

function suggestWedge(draft: ThinkIdeaDraft, lang: InputLanguage): string {
  const sector = draft.targetUser.toLowerCase()
  const pain = draft.problem.toLowerCase()

  if (/\b(peluquer|barber|salon|sal[oó]n)\b/i.test(sector + pain)) {
    return lang === 'es'
      ? 'Disponibilidad en tiempo real + reserva sin llamar: el cliente ve horarios libres y confirma en 2 taps; el dueño deja el cuaderno.'
      : 'Real-time availability + booking without calling: clients see open slots and confirm in 2 taps; owners ditch the notebook.'
  }
  if (/\b(reserv|agenda|turno|booking)\b/i.test(pain)) {
    return lang === 'es'
      ? 'Eliminar la fricción de "llamar y esperar": mostrar disponibilidad real y confirmar al instante.'
      : 'Remove "call and wait" friction: show real availability and confirm instantly.'
  }
  return lang === 'es'
    ? 'Hacer UNA cosa ridículamente simple que el status quo no hace bien.'
    : 'Make ONE thing ridiculously simple that the status quo does poorly.'
}

function strategicThinkReply(
  draft: ThinkIdeaDraft,
  lang: InputLanguage,
): { critique: string; wedge: string; mvp: string; nextQuestion: string } {
  const wedge = suggestWedge(draft, lang)
  const mvp =
    lang === 'es'
      ? 'Link compartible por WhatsApp donde el cliente elige servicio + horario; el dueño ve el calendario del día en el celular.'
      : 'WhatsApp-shareable link where the client picks service + slot; owner sees today\'s calendar on their phone.'

  if (lang === 'es') {
    return {
      critique: `${reflectBack(draft, lang)}\n\nMi lectura: el mercado ya tiene Calendly y WhatsApp, pero en peluquerías chicas el wedge no es "otra app de agenda" — es que el cliente vea horarios reales sin llamar y el dueño deje papel/lapicera sin perder control.\n\nTres ángulos:\n1) Solo reservas (lo más chico, más rápido de vender)\n2) Reservas + recordatorios automáticos (menos no-shows)\n3) Reservas + fidelización (más ambicioso)\n\nYo arrancaría con (1): un link por WhatsApp, disponibilidad en vivo, confirmación al toque. Si eso funciona en 3 peluquerías, después sumás recordatorios.`,
      wedge,
      mvp,
      nextQuestion: '',
    }
  }

  return {
    critique: `${reflectBack(draft, lang)}\n\nMy read: Calendly and WhatsApp exist, but for small salons the wedge isn't "another scheduling app" — it's clients seeing real slots without calling and owners ditching pen-and-paper without losing control.\n\nThree angles:\n1) Booking only (smallest, fastest to sell)\n2) Booking + auto reminders (fewer no-shows)\n3) Booking + loyalty (more ambitious)\n\nI'd start with (1): a WhatsApp link, live availability, instant confirmation. If that works in 3 salons, add reminders.`,
    wedge,
    mvp,
    nextQuestion: '',
  }
}

const DEEP_QUESTIONS: Record<ExploreLayer, Record<InputLanguage, string>> = {
  targetUser: {
    es: 'Si tuvieras que elegir UNA persona real — con nombre y todo — ¿quién sería tu primer usuario?',
    en: 'If you had to pick ONE real person — name and all — who would be your first user?',
  },
  problem: {
    es: 'Contame la última vez que pasó: ¿qué hiciste, qué sentiste, y cuánto te costó (tiempo, plata, paciencia)?',
    en: 'Tell me the last time it happened: what did you do, how did it feel, and what did it cost you?',
  },
  insight: {
    es: '¿Por qué creés que sigue sin resolverse? ¿Qué ves vos que otros no ven?',
    en: 'Why do you think it\'s still unsolved? What do you see that others don\'t?',
  },
  alternatives: {
    es: '¿Qué hace la gente HOY cuando pasa esto? WhatsApp, Excel, llamar, nada — sé específico.',
    en: 'What do people do TODAY when this happens? WhatsApp, Excel, calling, nothing — be specific.',
  },
  solution: {
    es: 'Si existiera mañana, ¿qué haría en una frase? ¿Qué cambia en su martes a la tarde?',
    en: 'If it existed tomorrow, what would it do in one sentence? What changes on their Tuesday afternoon?',
  },
  wedge: {
    es: '¿Por qué alguien dejaría lo que ya hace por tu versión? ¿Qué sería 10x mejor en UNA cosa?',
    en: 'Why would someone leave what they already do for yours? What\'s 10x better on ONE thing?',
  },
  mvp: {
    es: 'Con 7 días y cero código perfecto: ¿cuál es la versión más chica que un humano real podría probar?',
    en: 'With 7 days and zero perfect code: what\'s the smallest version a real human could try?',
  },
  firstUsers: {
    es: '¿Conocés a 3 personas que ya se quejen de esto? ¿Podrías escribirles esta semana con una pregunta, no un pitch?',
    en: 'Do you know 3 people who already complain about this? Could you message them this week with a question, not a pitch?',
  },
}

function betterAngleFor(draft: ThinkIdeaDraft, lang: InputLanguage): string {
  if (!draft.problem || draft.wedge) return ''
  if (draft.alternatives) {
    return lang === 'es'
      ? `Si ya usan ${draft.alternatives}, tu ventana puede ser hacer eso 10x más simple — no reinventar todo.`
      : `If they already use ${draft.alternatives}, your window might be making that 10x simpler — not reinventing everything.`
  }
  return lang === 'es'
    ? 'A veces la idea más fuerte no es una app — es el momento exacto del dolor.'
    : 'Sometimes the strongest idea isn\'t an app — it\'s the exact moment of pain.'
}

function weakAssumptionsFor(draft: ThinkIdeaDraft, lang: InputLanguage): string[] {
  const out: string[] = []
  if (draft.solution && !draft.alternatives) {
    out.push(
      lang === 'es'
        ? 'Asumís que la gente quiere cambiar de hábito sin un dolor fuerte'
        : 'You assume people will change habits without acute pain',
    )
  }
  if (draft.targetUser && !draft.firstUsers) {
    out.push(
      lang === 'es'
        ? 'Todavía no validaste que conozcas a esos usuarios en la vida real'
        : 'You haven\'t validated that you know those users in real life',
    )
  }
  return out.slice(0, 2)
}

export function isIdeaBuildReady(draft: ThinkIdeaDraft, turns: string[]): boolean {
  const substantive = turns.filter((t) => t.trim().length > 12 && !isVagueStart(t) && !isGreeting(t))
  return (
    Boolean(draft.targetUser && draft.problem && draft.solution && draft.wedge) &&
    substantive.length >= 3 &&
    formatRefinedIdea(draft, 'es').length > 50
  )
}

export function conversationalThinkReply(
  input: string,
  history: ThinkMessage[],
  draft: ThinkIdeaDraft,
  lang: InputLanguage,
): { critique: string; betterAngle: string; weakAssumptions: string[]; nextQuestion: string; wedge?: string; mvp?: string } {
  const turns = [...history.filter((m) => m.role === 'user').map((m) => m.content), input]
  const turn = turns.length
  const reflect = reflectBack(draft, lang)
  const next = nextExploreLayer(draft)
  const alreadyAsked = askedQuestions(history)
  const hasEnoughContext = Boolean(draft.targetUser && draft.problem)

  if (wantsAiToThink(input) || (isPushback(input) && hasEnoughContext)) {
    const strategic = strategicThinkReply(draft, lang)
    return {
      critique: strategic.critique,
      betterAngle: betterAngleFor({ ...draft, wedge: strategic.wedge }, lang),
      weakAssumptions: weakAssumptionsFor(draft, lang),
      nextQuestion: strategic.nextQuestion,
      wedge: strategic.wedge,
      mvp: strategic.mvp,
    }
  }

  if (isPushback(input)) {
    const q = next ? pickFreshQuestion(next, lang, alreadyAsked) : ''
    const body = lang === 'es'
      ? `Tenés razón — ya lo habías dicho. ${reflect}\n\n${hasEnoughContext ? suggestWedge(draft, lang) : 'Sigamos desde lo que ya contaste.'}`
      : `You're right — you already said that. ${reflect}\n\n${hasEnoughContext ? suggestWedge(draft, lang) : 'Let\'s continue from what you shared.'}`
    return {
      critique: q ? `${body}\n\n${q}` : body,
      betterAngle: betterAngleFor(draft, lang),
      weakAssumptions: weakAssumptionsFor(draft, lang),
      nextQuestion: q,
    }
  }

  if (isAgreement(input) && !next) {
    const summary = formatRefinedIdea(draft, lang)
    const closeQ = lang === 'es'
      ? '¿Algo que cambiarías antes de guardarla o pasarla a Build?'
      : 'Anything you\'d change before saving or turning it into a Build?'
    return {
      critique: lang === 'es'
        ? `Creo que llegamos a algo sólido:\n\n${summary}\n\n${closeQ}`
        : `I think we landed on something solid:\n\n${summary}\n\n${closeQ}`,
      betterAngle: betterAngleFor(draft, lang),
      weakAssumptions: weakAssumptionsFor(draft, lang),
      nextQuestion: closeQ,
    }
  }

  if (turn === 1) {
    if (isGreeting(input)) {
      const q = lang === 'es'
        ? '¿Qué vas a hacer existir hoy?'
        : 'What are you going to make exist today?'
      return {
        critique: lang === 'es'
          ? `Hola. Contame la idea en una frase — puede ser una frustración, algo que viste en un negocio, o algo que todavía no sabés nombrar. Yo te ayudo a afilarla.`
          : `Hey. Tell me the idea in one sentence — a frustration, something you saw in a business, or something you can't name yet. I'll help you sharpen it.`,
        betterAngle: '',
        weakAssumptions: [],
        nextQuestion: q,
      }
    }
    if (isUnsure(input) || isVagueStart(input)) {
      return {
        critique: lang === 'es'
          ? `No hace falta tenerla clara. Contame un dolor que hayas visto o vivido — sector, quién sufre, qué hacen hoy. Con eso ya puedo proponerte ángulos.`
          : `You don't need it clear. Tell me a pain you've seen or lived — sector, who suffers, what they do today. That's enough for me to propose angles.`,
        betterAngle: betterAngleFor(draft, lang),
        weakAssumptions: [],
        nextQuestion: '',
      }
    }
  }

  if (hasEnoughContext && (next === 'wedge' || next === 'insight' || wantsAiToThink(input))) {
    const strategic = strategicThinkReply(draft, lang)
    return {
      critique: strategic.critique,
      betterAngle: betterAngleFor({ ...draft, wedge: strategic.wedge }, lang),
      weakAssumptions: weakAssumptionsFor(draft, lang),
      nextQuestion: strategic.nextQuestion,
      wedge: strategic.wedge,
      mvp: strategic.mvp,
    }
  }

  if (!next) {
    const summary = formatRefinedIdea(draft, lang)
    const closeQ = lang === 'es'
      ? '¿Te cierra así o hay algo que quieras empujar más?'
      : 'Does this land, or is there something you want to push further on?'
    return {
      critique: lang === 'es'
        ? `${reflect}\n\n${summary}\n\n${closeQ}`
        : `${reflect}\n\n${summary}\n\n${closeQ}`,
      betterAngle: betterAngleFor(draft, lang),
      weakAssumptions: weakAssumptionsFor(draft, lang),
      nextQuestion: closeQ,
    }
  }

  const q = pickFreshQuestion(next, lang, alreadyAsked)
  const angle = betterAngleFor(draft, lang)
  const synthesis = reflect || (lang === 'es' ? 'Interesante.' : 'Interesting.')
  const value = angle || (next === 'wedge' && hasEnoughContext ? suggestWedge(draft, lang) : '')

  const critique = [synthesis, value, q].filter(Boolean).join('\n\n')

  return {
    critique,
    betterAngle: angle,
    weakAssumptions: weakAssumptionsFor(draft, lang),
    nextQuestion: q,
  }
}

export function buildThinkResponseFromConversation(
  input: string,
  history: ThinkMessage[],
  lang: InputLanguage,
) {
  const turns = [...history.filter((m) => m.role === 'user').map((m) => m.content), input]
  const lastDraft =
    [...history].reverse().find((m) => m.role === 'exist' && m.response?.ideaDraft)?.response
      ?.ideaDraft ?? EMPTY_IDEA_DRAFT
  const ideaDraft = extractIdeaDraftFromTurns(turns, lastDraft)
  const refinedIdea = formatRefinedIdea(ideaDraft, lang)
  const { critique, betterAngle, weakAssumptions, nextQuestion, wedge, mvp } = conversationalThinkReply(
    input,
    history,
    ideaDraft,
    lang,
  )
  if (wedge) ideaDraft.wedge = pickLongest(ideaDraft.wedge, wedge)
  if (mvp) ideaDraft.mvp = pickLongest(ideaDraft.mvp, mvp)
  const refinedIdeaUpdated = formatRefinedIdea(ideaDraft, lang)
  const buildReady = isIdeaBuildReady(ideaDraft, turns)

  return {
    critique,
    refinedIdea: refinedIdeaUpdated || refinedIdea,
    ideaDraft,
    buildReady,
    betterAngle,
    weakAssumptions,
    nextQuestion,
  }
}
