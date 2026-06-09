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
  ]
  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match?.[1]) return cleanSlot(match[1])
  }
  if (/\b(frustr|problema|dolor|tarda|pierde|difícil|dificil|molest|odio|llamar|reservar|agenda)\b/i.test(text)) {
    return cleanSlot(text)
  }
  return ''
}

function extractAlternatives(text: string): string {
  if (/\b(whatsapp|excel|cuaderno|llamar|llamada|instagram|dm|manual|papel|google calendar|calendly|nada)\b/i.test(text)) {
    return cleanSlot(text)
  }
  return ''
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
  if (draft.alternatives) bits.push(lang === 'es' ? `hoy lo resuelven con ${draft.alternatives}` : `today they use ${draft.alternatives}`)
  if (!bits.length) return ''
  return lang === 'es' ? `Escucho que ${bits.join(', ')}.` : `I'm hearing ${bits.join(', ')}.`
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
): { critique: string; betterAngle: string; weakAssumptions: string[]; nextQuestion: string } {
  const turns = [...history.filter((m) => m.role === 'user').map((m) => m.content), input]
  const turn = turns.length
  const reflect = reflectBack(draft, lang)
  const next = nextExploreLayer(draft)

  if (isPushback(input)) {
    const q = next ? DEEP_QUESTIONS[next][lang] : lang === 'es'
      ? '¿Qué es lo más importante que quieras definir ahora?'
      : 'What\'s the most important thing to nail down now?'
    return {
      critique: lang === 'es'
        ? `Tenés razón, perdón — ya lo habías dicho. ${reflect}\n\nSigamos desde ahí. ${q}`
        : `You're right, sorry — you already said that. ${reflect}\n\nLet's continue from there. ${q}`,
      betterAngle: betterAngleFor(draft, lang),
      weakAssumptions: weakAssumptionsFor(draft, lang),
      nextQuestion: q,
    }
  }

  if (isAgreement(input) && !next) {
    const summary = formatRefinedIdea(draft, lang)
    const q = lang === 'es'
      ? '¿Algo que cambiarías antes de guardarla o pasarla a Build?'
      : 'Anything you\'d change before saving or turning it into a Build?'
    return {
      critique: lang === 'es'
        ? `Creo que llegamos a algo sólido:\n\n${summary}\n\n${q}`
        : `I think we landed on something solid:\n\n${summary}\n\n${q}`,
      betterAngle: betterAngleFor(draft, lang),
      weakAssumptions: weakAssumptionsFor(draft, lang),
      nextQuestion: q,
    }
  }

  if (turn === 1) {
    if (isGreeting(input)) {
      const q = lang === 'es'
        ? '¿Qué vas a hacer existir hoy?'
        : 'What are you going to make exist today?'
      return {
        critique: lang === 'es'
          ? `Hola. ${q}\n\nPuede ser una frustración personal, algo que viste en un negocio, o una idea que todavía no sabés cómo nombrar.`
          : `Hey. ${q}\n\nCould be a personal frustration, something you saw in a business, or an idea you can't name yet.`,
        betterAngle: '',
        weakAssumptions: [],
        nextQuestion: q,
      }
    }
    if (isUnsure(input) || isVagueStart(input)) {
      const q = DEEP_QUESTIONS.problem[lang]
      return {
        critique: lang === 'es'
          ? `No hace falta tenerla clara — las mejores ideas empiezan con un dolor.\n\n${q}`
          : `You don't need it clear — the best ideas start with a pain.\n\n${q}`,
        betterAngle: betterAngleFor(draft, lang),
        weakAssumptions: [],
        nextQuestion: q,
      }
    }
  }

  const layer = next ?? 'wedge'
  const q = DEEP_QUESTIONS[layer][lang]
  const opener = turn <= 2
    ? lang === 'es' ? 'Esto tiene potencial.' : 'This has potential.'
    : reflect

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

  return {
    critique: opener ? `${opener}\n\n${q}` : q,
    betterAngle: betterAngleFor(draft, lang),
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
  const { critique, betterAngle, weakAssumptions, nextQuestion } = conversationalThinkReply(
    input,
    history,
    ideaDraft,
    lang,
  )
  const buildReady = isIdeaBuildReady(ideaDraft, turns)

  return { critique, refinedIdea, ideaDraft, buildReady, betterAngle, weakAssumptions, nextQuestion }
}
