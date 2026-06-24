export type BlueprintStage = 'idea' | 'planning' | 'building' | 'launching'

export interface BlueprintMvpScope {
  build_first: string[]
  avoid_for_now: string[]
  later: string[]
}

export interface BlueprintPositioning {
  one_liner: string
  headline: string
  subheadline: string
  cta: string
  category: string
  not_this_but_this: string
}

export interface BlueprintMonetization {
  who_pays: string
  why_they_pay: string
  model: string
  initial_price: string
  free_vs_paid: string
  payment_validation_test: string
}

export interface BlueprintLaunchPlan {
  angle: string
  launch_tweet: string
  where_to_post: string[]
  who_to_dm: string[]
  questions_to_ask: string[]
  success_metrics: string[]
}

export interface BlueprintRisk {
  type: string
  risk: string
  mitigation: string
}

export interface ExecutionBlueprint {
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
  mvp_scope: BlueprintMvpScope
  positioning: BlueprintPositioning
  monetization: BlueprintMonetization
  launch_plan: BlueprintLaunchPlan
  risks: BlueprintRisk[]
  next_actions: string[]
  assumptions: string[]
  open_questions: string[]
}
