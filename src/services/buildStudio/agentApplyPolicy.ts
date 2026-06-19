import type { StudioIntent } from '../../types/studio'

/** Small, safe edits — auto-apply with working steps + result. */
const AUTO_APPLY_INTENTS = new Set<StudioIntent | string>([
  'change_primary_button_color',
  'change_accent_color',
  'change_background_color',
  'fix_error',
  'llm_agent',
])

/** Medium/large — show plan card and require Apply. */
const PLAN_REVIEW_INTENTS = new Set<StudioIntent | string>([
  'generate_mvp',
  'generate_phase_two',
  'improve_design',
  'improve_screen_design',
  'change_design_variant',
  'improve_current_page_professionally',
  'add_interactive_background',
  'add_auth',
  'add_dashboard',
  'add_admin',
  'add_payments',
  'add_mercado_pago',
  'add_stripe',
  'add_database',
  'add_booking',
  'add_checkout',
  'add_product_catalog',
  'prepare_launch',
])

export function shouldAutoApplyIntent(intent: string): boolean {
  return AUTO_APPLY_INTENTS.has(intent)
}

export function requiresPlanReview(intent: string): boolean {
  if (shouldAutoApplyIntent(intent)) return false
  return PLAN_REVIEW_INTENTS.has(intent) || !['blocking_launch', 'summarize_changes', 'unknown'].includes(intent)
}

export function resolveCanAutoApply(intent: string, requiresConfirmation?: boolean): boolean {
  if (requiresConfirmation) return false
  return shouldAutoApplyIntent(intent)
}
