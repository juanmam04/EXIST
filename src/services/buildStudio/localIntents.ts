import type { StudioIntent } from '../../types/studio'

/** Read-only intents — never invoke the build agent for these. */
export const READ_ONLY_LOCAL_INTENTS = new Set<StudioIntent>(['blocking_launch', 'summarize_changes'])

export function isReadOnlyLocalIntent(intent: StudioIntent): boolean {
  return READ_ONLY_LOCAL_INTENTS.has(intent)
}

/** @deprecated Cursor mode routes mutations to the AI agent. */
export function isLocalSupportedIntent(_intent: StudioIntent): boolean {
  return false
}
