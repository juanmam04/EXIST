import type { Build } from '../types/build'
import type { StudioBlock, StudioState, StudioTemplate, StudioVersion } from '../types/studio'
import {
  applyChanges,
  buildContextFromBuild,
  createVersion,
  generateChangesSummary,
  migrateStudioState,
  proposeChanges,
  restoreVersion,
} from '../services/buildStudioService'
import { appStateEquals } from '../services/buildStudio/appStateUtils'

function block(
  type: StudioBlock['type'],
  title: string,
  extra?: Partial<StudioBlock>,
): StudioBlock {
  return { id: crypto.randomUUID(), type, title, ...extra }
}

export function templateBaseBlocks(template: StudioTemplate, buildName: string): StudioBlock[] {
  const taglines: Record<StudioTemplate, string> = {
    saas: 'The simplest way to run your workflow.',
    marketplace: 'Find what you need. List what you have.',
    ecommerce: 'Shop curated products with confidence.',
    'ai-tool': 'AI that does the work — you stay in control.',
    directory: 'Discover the best options in one place.',
    booking: 'Book appointments in minutes.',
    landing: 'Join the waitlist.',
    community: 'Your community, one home.',
    'job-board': 'Jobs that matter.',
    dashboard: 'A clear internal dashboard.',
  }

  return [
    block('nav', buildName, { subtitle: 'Home · Features · Pricing' }),
    block('hero', buildName, {
      subtitle: taglines[template],
      cta: 'Get started',
    }),
    block('footer', buildName, { subtitle: '© 2026 · Built with EXIST' }),
  ]
}

export function createInitialStudio(build: Build): StudioState {
  return migrateStudioState(undefined, build)
}

export interface StudioCommandResult {
  version: StudioVersion
  changes: string[]
}

export function applyStudioCommand(
  state: StudioState,
  command: string,
  build: Pick<Build, 'name' | 'originalIdea' | 'buildConfig'>,
): StudioCommandResult | null {
  const ctx = buildContextFromBuild(build as Build)
  const proposal = proposeChanges(command, ctx, state.appState)
  if (!proposal || proposal.readOnly) return null
  const after = applyChanges(proposal, state.appState, ctx)
  if (appStateEquals(state.appState, after)) return null
  const changes = generateChangesSummary(state.appState, after)
  const versionNumber = (state.versions[0]?.number ?? 0) + 1
  const version = createVersion(command, after, changes, build.name, versionNumber)
  return { version, changes: changes.map((c) => c.label) }
}

export function restoreStudioVersion(state: StudioState, versionId: string): StudioState {
  return restoreVersion(state, versionId)
}

export function appendStudioVersion(state: StudioState, version: StudioVersion): StudioState {
  return {
    ...state,
    versions: [version, ...state.versions].slice(0, 20),
    activeVersionId: version.id,
  }
}
