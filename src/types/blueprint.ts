export const BLUEPRINT_STAGES = [
  'just an idea',
  'building MVP',
  'launched but no users',
  'users but no revenue',
] as const

export const BLUEPRINT_GOALS = [
  'define MVP',
  'improve positioning',
  'monetize',
  'prepare launch',
] as const

export type BlueprintStage = (typeof BLUEPRINT_STAGES)[number]
export type BlueprintGoal = (typeof BLUEPRINT_GOALS)[number]

export interface BlueprintInput {
  idea: string
  target_user: string
  problem: string
  stage: BlueprintStage
  goal: BlueprintGoal
}

export interface BlueprintResult {
  product_promise: string
  target_user: string
  core_pain: string
  mvp_scope: string
  build_first: string[]
  avoid_for_now: string[]
  landing_headline: string
  landing_subheadline: string
  pricing_suggestion: string
  launch_tweet: string
  seven_day_plan: string[]
}
