import type { Build } from '../types/build'
import type { StudioBlock, StudioState, StudioTemplate, StudioVersion } from '../types/studio'
import { createDefaultStudioExtras } from '../types/studio'
import { scaffoldProjectFiles } from './studioProjectFiles'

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
  const template = mapProductTypeToTemplate(build.buildConfig?.productType)
  const blocks = templateBaseBlocks(template, build.name)
  const extras = createDefaultStudioExtras()
  const files = scaffoldProjectFiles(build.name, template, blocks, extras.theme, [])
  const version: StudioVersion = {
    id: crypto.randomUUID(),
    versionNumber: 1,
    versionLabel: 'v1',
    command: 'Initialize template',
    summary: `Started with ${template} template`,
    friendlySummary: `Tu app empezó con el template ${template}. Versión v1.`,
    blocks,
    theme: extras.theme,
    modules: [],
    fileDiffs: [],
    createdAt: new Date().toISOString(),
  }
  return {
    template,
    versions: [version],
    activeVersionId: version.id,
    ...extras,
    versionCounter: 1,
    files,
  }
}

function mapProductTypeToTemplate(productType?: string): StudioTemplate {
  switch (productType) {
    case 'marketplace':
      return 'marketplace'
    case 'ecommerce':
      return 'ecommerce'
    case 'ai-tool':
      return 'ai-tool'
    case 'directory':
      return 'directory'
    default:
      return 'saas'
  }
}

function normalizeCommand(cmd: string): string {
  return cmd.trim().toLowerCase()
}

function hasBlockType(blocks: StudioBlock[], type: StudioBlock['type']): boolean {
  return blocks.some((b) => b.type === type)
}

export interface StudioCommandResult {
  version: StudioVersion
  changes: string[]
}

export function applyStudioCommand(
  state: StudioState,
  command: string,
  buildName: string,
): StudioCommandResult {
  const active = state.versions.find((v) => v.id === state.activeVersionId)
  const baseBlocks = active?.blocks ?? templateBaseBlocks(state.template, buildName)
  const cmd = normalizeCommand(command)
  const changes: string[] = []
  let blocks = [...baseBlocks]

  if (cmd.includes('landing') || cmd.includes('create landing') || cmd === 'start') {
    if (!hasBlockType(blocks, 'hero')) {
      blocks.splice(1, 0, block('hero', buildName, { subtitle: 'Ship your idea faster.', cta: 'Start free' }))
      changes.push('Added hero landing section')
    }
  }

  if (cmd.includes('feature')) {
    if (!hasBlockType(blocks, 'features')) {
      const idx = blocks.findIndex((b) => b.type === 'hero') + 1 || 1
      blocks.splice(idx, 0, block('features', 'Why it works', {
        items: ['Fast setup', 'Clear outcomes', 'Built for real users'],
      }))
      changes.push('Added features section')
    }
  }

  if (cmd.includes('auth') || cmd.includes('login') || cmd.includes('signup')) {
    if (!hasBlockType(blocks, 'auth')) {
      blocks.push(block('auth', 'Sign in / Sign up', {
        subtitle: 'Email + password · OAuth coming soon',
        items: ['Create account', 'Secure session', 'Profile settings'],
      }))
      changes.push('Added auth screens preview')
    }
  }

  if (cmd.includes('payment') || cmd.includes('billing') || cmd.includes('pricing')) {
    if (!hasBlockType(blocks, 'pricing')) {
      blocks.push(block('pricing', 'Pricing', {
        items: ['Free — explore', 'Pro — $12/mo', 'Team — custom'],
        cta: 'Choose plan',
      }))
      changes.push('Added pricing / payments section')
    }
  }

  if (cmd.includes('admin') || cmd.includes('dashboard')) {
    if (!hasBlockType(blocks, 'admin')) {
      blocks.push(block('admin', 'Admin dashboard', {
        items: ['Users overview', 'Activity feed', 'Settings'],
      }))
      changes.push('Added admin dashboard preview')
    }
  }

  if (cmd.includes('cta') || cmd.includes('waitlist')) {
    if (!hasBlockType(blocks, 'cta')) {
      const footerIdx = blocks.findIndex((b) => b.type === 'footer')
      const ctaBlock = block('cta', 'Join the waitlist', { cta: 'Get early access' })
      if (footerIdx >= 0) blocks.splice(footerIdx, 0, ctaBlock)
      else blocks.push(ctaBlock)
      changes.push('Added waitlist CTA')
    }
  }

  if (changes.length === 0) {
    const idx = blocks.findIndex((b) => b.type === 'features')
    if (idx >= 0) {
      const feat = blocks[idx]
      blocks[idx] = {
        ...feat,
        items: [...(feat.items ?? []), `Update: ${command.slice(0, 80)}`],
      }
      changes.push('Extended features based on your prompt')
    } else {
      blocks.splice(1, 0, block('features', 'Custom update', {
        items: [command.slice(0, 120)],
      }))
      changes.push('Added section from your prompt')
    }
  }

  const version: StudioVersion = {
    id: crypto.randomUUID(),
    versionNumber: 0,
    versionLabel: 'draft',
    command,
    summary: changes.join(' · '),
    friendlySummary: changes[0] ?? 'Cambio pendiente',
    blocks,
    createdAt: new Date().toISOString(),
  }

  return { version, changes }
}

export function restoreStudioVersion(state: StudioState, versionId: string): StudioState {
  if (!state.versions.some((v) => v.id === versionId)) return state
  return { ...state, activeVersionId: versionId }
}

export function appendStudioVersion(state: StudioState, version: StudioVersion): StudioState {
  return {
    ...state,
    versions: [version, ...state.versions].slice(0, 20),
    activeVersionId: version.id,
  }
}
