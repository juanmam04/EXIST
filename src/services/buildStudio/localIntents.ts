import type { StudioIntent } from '../../types/studio'

/** Intents resolved locally — never invoke /api/studio/agent for these. */
export const LOCAL_SUPPORTED_INTENTS = new Set<StudioIntent>([
  'generate_mvp',
  'improve_current_page_professionally',
  'add_interactive_background',
  'add_auth',
  'add_dashboard',
  'add_admin',
  'add_mercado_pago',
  'add_payments',
  'add_stripe',
  'fix_error',
  'blocking_launch',
  'summarize_changes',
  'change_primary_button_color',
  'change_accent_color',
])

export function isLocalSupportedIntent(intent: StudioIntent): boolean {
  return LOCAL_SUPPORTED_INTENTS.has(intent)
}
