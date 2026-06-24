import type { BlueprintStage } from '../src/types/executionBlueprint.js'

export interface ExecutionBlueprintPayload {
  name: string
  originalIdea: string
  stage: BlueprintStage
  clarity_score: number
  launch_readiness_score: number
  main_risk: string
  product_promise: string
  target_user: string
  core_pain: string
  desired_outcome: string
  mvp_scope: {
    build_first: string[]
    avoid_for_now: string[]
    later: string[]
  }
  positioning: {
    one_liner: string
    headline: string
    subheadline: string
    cta: string
    category: string
    not_this_but_this: string
  }
  monetization: {
    who_pays: string
    why_they_pay: string
    model: string
    initial_price: string
    free_vs_paid: string
    payment_validation_test: string
  }
  launch_plan: {
    angle: string
    launch_tweet: string
    where_to_post: string[]
    who_to_dm: string[]
    questions_to_ask: string[]
    success_metrics: string[]
  }
  risks: { type: string; risk: string; mitigation: string }[]
  next_actions: string[]
  assumptions: string[]
  open_questions: string[]
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isStringArray(value: unknown, minLength = 1, maxLength = 20): value is string[] {
  return (
    Array.isArray(value) &&
    value.length >= minLength &&
    value.length <= maxLength &&
    value.every((item) => isNonEmptyString(item))
  )
}

function isScore(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100
}

const STAGES = new Set(['idea', 'planning', 'building', 'launching'])

export function validateExecutionBlueprint(data: unknown): data is ExecutionBlueprintPayload {
  if (!data || typeof data !== 'object') return false
  const d = data as Record<string, unknown>

  if (!isNonEmptyString(d.name)) return false
  if (!isNonEmptyString(d.stage) || !STAGES.has(d.stage as string)) return false
  if (!isScore(d.clarity_score)) return false
  if (!isScore(d.launch_readiness_score)) return false
  if (!isNonEmptyString(d.main_risk)) return false
  if (!isNonEmptyString(d.product_promise)) return false
  if (!isNonEmptyString(d.target_user)) return false
  if (!isNonEmptyString(d.core_pain)) return false
  if (!isNonEmptyString(d.desired_outcome)) return false

  const mvp = d.mvp_scope as Record<string, unknown>
  if (!mvp || typeof mvp !== 'object') return false
  if (!isStringArray(mvp.build_first, 2, 8)) return false
  if (!isStringArray(mvp.avoid_for_now, 2, 10)) return false
  if (!isStringArray(mvp.later, 1, 8)) return false

  const pos = d.positioning as Record<string, unknown>
  if (!pos || typeof pos !== 'object') return false
  for (const key of ['one_liner', 'headline', 'subheadline', 'cta', 'category', 'not_this_but_this']) {
    if (!isNonEmptyString(pos[key])) return false
  }

  const mon = d.monetization as Record<string, unknown>
  if (!mon || typeof mon !== 'object') return false
  for (const key of ['who_pays', 'why_they_pay', 'model', 'initial_price', 'free_vs_paid', 'payment_validation_test']) {
    if (!isNonEmptyString(mon[key])) return false
  }

  const launch = d.launch_plan as Record<string, unknown>
  if (!launch || typeof launch !== 'object') return false
  if (!isNonEmptyString(launch.angle)) return false
  if (!isNonEmptyString(launch.launch_tweet)) return false
  if (!isStringArray(launch.where_to_post, 1, 8)) return false
  if (!isStringArray(launch.who_to_dm, 1, 8)) return false
  if (!isStringArray(launch.questions_to_ask, 1, 8)) return false
  if (!isStringArray(launch.success_metrics, 1, 8)) return false

  if (!Array.isArray(d.risks) || d.risks.length < 3) return false
  for (const r of d.risks) {
    if (!r || typeof r !== 'object') return false
    const risk = r as Record<string, unknown>
    if (!isNonEmptyString(risk.type)) return false
    if (!isNonEmptyString(risk.risk)) return false
    if (!isNonEmptyString(risk.mitigation)) return false
  }

  if (!isStringArray(d.next_actions, 5, 7)) return false
  if (!isStringArray(d.assumptions, 1, 8)) return false
  if (!isStringArray(d.open_questions, 1, 8)) return false

  return true
}

export type { ExecutionBlueprintPayload as ExecutionSystemPayload }
