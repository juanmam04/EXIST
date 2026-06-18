import type { StudioIntent } from '../types/studio'
import type { StudioBuildMode } from '../types/github'

/** Intents that mutate project files / versions — require GitHub or preview-only choice */
const REAL_BUILD_INTENTS = new Set<StudioIntent>([
  'generate_mvp',
  'generate_phase_two',
  'change_primary_button_color',
  'change_accent_color',
  'change_background_color',
  'improve_screen_design',
  'change_design_variant',
  'improve_design',
  'improve_current_page_professionally',
  'add_auth',
  'add_dashboard',
  'add_admin',
  'add_listings',
  'add_product_catalog',
  'add_cart',
  'add_checkout',
  'add_orders',
  'add_inventory',
  'add_payments',
  'add_mercado_pago',
  'add_stripe',
  'add_database',
  'add_provider_profiles',
  'add_search',
  'add_reviews',
  'add_favorites',
  'add_booking',
  'add_pricing',
  'fix_error',
])

const READ_ONLY_INTENTS = new Set<StudioIntent>([
  'blocking_launch',
  'summarize_changes',
  'unknown',
])

export function isRealBuildIntent(intent: StudioIntent): boolean {
  return REAL_BUILD_INTENTS.has(intent)
}

export function isReadOnlyIntent(intent: StudioIntent): boolean {
  return READ_ONLY_INTENTS.has(intent)
}

export function requiresGitHubForExport(): boolean {
  return true
}

export function requiresGitHubForDeploy(): boolean {
  return true
}

export function canApplyWithoutGitHub(buildMode: StudioBuildMode): boolean {
  return buildMode === 'preview_only'
}

export function needsGitHubGate(
  intent: StudioIntent,
  buildMode: StudioBuildMode,
  githubConnected: boolean,
  repoConnected: boolean,
): 'none' | 'connect_github' | 'select_repo' {
  if (!isRealBuildIntent(intent)) return 'none'
  if (buildMode === 'preview_only') return 'none'
  if (buildMode === 'real_build' && repoConnected) return 'none'
  if (!githubConnected) return 'connect_github'
  return 'select_repo'
}

export function suggestRepoName(buildName: string): string {
  return buildName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 40) || 'my-app'
}
