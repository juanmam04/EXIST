import {
  BLUEPRINT_GOALS,
  BLUEPRINT_STAGES,
  type BlueprintGoal,
  type BlueprintInput,
  type BlueprintResult,
  type BlueprintStage,
} from '../src/types/blueprint.js'

export class BlueprintValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'BlueprintValidationError'
  }
}

const MIN_IDEA_LENGTH = 20
const MAX_FIELD = 4000

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0
}

function stringArray(v: unknown, min = 1, max = 12): v is string[] {
  if (!Array.isArray(v)) return false
  if (v.length < min || v.length > max) return false
  return v.every((item) => typeof item === 'string' && item.trim().length > 0)
}

export function validateBlueprintInput(body: unknown): BlueprintInput {
  if (!body || typeof body !== 'object') {
    throw new BlueprintValidationError('Invalid request body.')
  }

  const raw = body as Record<string, unknown>
  const idea = typeof raw.idea === 'string' ? raw.idea.trim() : ''

  if (idea.length < MIN_IDEA_LENGTH) {
    throw new BlueprintValidationError(
      `Describe your idea in at least ${MIN_IDEA_LENGTH} characters.`,
    )
  }
  if (idea.length > MAX_FIELD) {
    throw new BlueprintValidationError('Idea is too long.')
  }

  const target_user = typeof raw.target_user === 'string' ? raw.target_user.trim().slice(0, 500) : ''
  const problem = typeof raw.problem === 'string' ? raw.problem.trim().slice(0, 500) : ''

  const stage = raw.stage as BlueprintStage
  if (!BLUEPRINT_STAGES.includes(stage)) {
    throw new BlueprintValidationError('Invalid stage.')
  }

  const goal = raw.goal as BlueprintGoal
  if (!BLUEPRINT_GOALS.includes(goal)) {
    throw new BlueprintValidationError('Invalid goal.')
  }

  return { idea, target_user, problem, stage, goal }
}

export function validateBlueprintResult(data: unknown): BlueprintResult {
  if (!data || typeof data !== 'object') {
    throw new BlueprintValidationError('AI returned invalid blueprint.')
  }

  const o = data as Record<string, unknown>

  const requiredStrings = [
    'product_promise',
    'target_user',
    'core_pain',
    'mvp_scope',
    'landing_headline',
    'landing_subheadline',
    'pricing_suggestion',
    'launch_tweet',
  ] as const

  for (const key of requiredStrings) {
    if (!isNonEmptyString(o[key])) {
      throw new BlueprintValidationError(`Blueprint missing field: ${key}`)
    }
  }

  if (!stringArray(o.build_first, 3, 8)) {
    throw new BlueprintValidationError('Blueprint missing build_first list.')
  }
  if (!stringArray(o.avoid_for_now, 2, 10)) {
    throw new BlueprintValidationError('Blueprint missing avoid_for_now list.')
  }
  if (!stringArray(o.seven_day_plan, 7, 7)) {
    throw new BlueprintValidationError('Blueprint must include exactly 7 days in seven_day_plan.')
  }

  return {
    product_promise: String(o.product_promise).trim(),
    target_user: String(o.target_user).trim(),
    core_pain: String(o.core_pain).trim(),
    mvp_scope: String(o.mvp_scope).trim(),
    build_first: (o.build_first as string[]).map((s) => s.trim()),
    avoid_for_now: (o.avoid_for_now as string[]).map((s) => s.trim()),
    landing_headline: String(o.landing_headline).trim(),
    landing_subheadline: String(o.landing_subheadline).trim(),
    pricing_suggestion: String(o.pricing_suggestion).trim(),
    launch_tweet: String(o.launch_tweet).trim(),
    seven_day_plan: (o.seven_day_plan as string[]).map((s) => s.trim()),
  }
}
