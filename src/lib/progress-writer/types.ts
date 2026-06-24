export interface ProgressOutputs {
  casual_tweet: string
  founder_tweet: string
  technical_tweet: string
  changelog: string
  linkedin_post: string
}

export interface ProgressUpdateRecord {
  id: string
  build_id: string
  raw_input: string
  tone: string
  voice: string | null
  outputs: ProgressOutputs
  created_at: string
}

export interface ProgressBuildContext {
  build_name: string
  product_promise: string
  target_user: string
  stage: string
  next_actions: string
  launch_angle: string
}

export interface ProgressGenerateInput {
  raw_input: string
  tone: string
  voice_preference?: string
  regenerate?: boolean
  variation?: number
  build_context: ProgressBuildContext
}

export type ProgressOutputKey = keyof ProgressOutputs

export interface ProgressOutputMeta {
  key: ProgressOutputKey
  title: string
  description: string
}
