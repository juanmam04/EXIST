import i18n from '../i18n/index'

export type IdeaValidationResult =
  | { valid: true }
  | { valid: false; reason: string }

const TRIVIAL_INPUTS = new Set([
  '.',
  ',',
  '!',
  '?',
  '...',
  '..',
  '-',
  '_',
  'a',
  'i',
  'ok',
  'yes',
  'no',
  'si',
  'sí',
  'test',
  'asdf',
  'qwerty',
  'hola',
  'hello',
  'hi',
  'hey',
  'xd',
  'lol',
  'idk',
  'n/a',
  'na',
  'none',
  'nothing',
  'nada',
])

function meaningfulWords(text: string): string[] {
  const words = text.match(/[\p{L}][\p{L}\p{M}'-]*/gu) ?? []
  return words.filter((w) => w.length >= 2)
}

function hasIdeaSignals(text: string): boolean {
  const lower = text.toLowerCase()
  const patterns = [
    /\b(build|make|create|start|launch|app|platform|tool|saas|product|service|website|marketplace)\b/,
    /\b(help|solve|fix|reduce|improve|automate|connect|track|manage|organize|simplify)\b/,
    /\b(for|people|users|teams|founders|students|businesses|creators|developers)\b/,
    /\b(problem|pain|need|want|wish|struggle|friction|idea|concept)\b/,
    /\b(mvp|market|monetize|revenue|subscription|workflow)\b/,
    /\b(quiero|crear|hacer|construir|app|plataforma|problema|usuarios|negocio)\b/,
  ]
  return patterns.some((p) => p.test(lower))
}

function looksLikeGibberish(text: string): boolean {
  const letters = text.replace(/[^\p{L}]/gu, '')
  if (letters.length < 4) return false

  const vowels = (letters.match(/[aeiouáéíóúüAEIOUÁÉÍÓÚÜ]/g) ?? []).length
  if (vowels / letters.length < 0.12) return true

  const lower = letters.toLowerCase()
  if (/^(asd|qwe|zxc|hjkl|jkl)/.test(lower)) return true

  const unique = new Set(lower).size
  if (letters.length >= 6 && unique <= 2) return true

  return false
}

/** Fast client-side gate — blocks empty, punctuation-only, and obvious junk */
export function quickValidateIdeaInput(input: string): IdeaValidationResult {
  const trimmed = input.trim()
  if (!trimmed) {
    return {
      valid: false,
      reason: i18n.t('errors.ideaDescribe'),
    }
  }

  if (trimmed.length <= 2) {
    return {
      valid: false,
      reason: i18n.t('errors.ideaTooShort'),
    }
  }

  const normalized = trimmed.toLowerCase()
  if (TRIVIAL_INPUTS.has(normalized)) {
    return {
      valid: false,
      reason: i18n.t('errors.ideaConcrete'),
    }
  }

  const withoutSpaces = trimmed.replace(/\s/g, '')
  if (/^[\p{P}\p{S}]+$/u.test(withoutSpaces)) {
    return {
      valid: false,
      reason: i18n.t('errors.punctuationOnly'),
    }
  }

  if (/^\d+$/.test(withoutSpaces)) {
    return {
      valid: false,
      reason: i18n.t('errors.numbersOnly'),
    }
  }

  if (/^(.)\1{2,}$/u.test(withoutSpaces)) {
    return {
      valid: false,
      reason: i18n.t('errors.notIdea'),
    }
  }

  return { valid: true }
}

/** Deeper analysis — simulates AI review; swap for real API later */
export function analyzeIdeaTransformability(input: string): IdeaValidationResult {
  const quick = quickValidateIdeaInput(input)
  if (!quick.valid) return quick

  const trimmed = input.trim()

  if (looksLikeGibberish(trimmed)) {
    return {
      valid: false,
      reason: i18n.t('errors.noSense'),
    }
  }

  const words = meaningfulWords(trimmed)
  if (words.length < 2 && trimmed.length < 20) {
    return {
      valid: false,
      reason: i18n.t('errors.addMore'),
    }
  }

  if (words.length < 3 && trimmed.length < 28 && !hasIdeaSignals(trimmed)) {
    return {
      valid: false,
      reason: i18n.t('errors.notTransformable'),
    }
  }

  return { valid: true }
}
