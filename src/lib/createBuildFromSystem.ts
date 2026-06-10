import type { Build, BuildSession, BuildWorkspace, Decision, ScopeItem } from '../types/build'
import type { BuildConfig } from '../types/buildConfig'
import type { ExecutionSystem } from '../types/executionSystem'
import { mockProgress } from './mockProgress'
import { createInitialStudio } from './studioEngine'

function scopeItem(text: string): ScopeItem {
  return { id: crypto.randomUUID(), text }
}

function session(partial: Omit<BuildSession, 'id'>): BuildSession {
  return { id: crypto.randomUUID(), ...partial }
}

export function createBuildFromSystem(
  system: ExecutionSystem,
  userId: string,
  id: string = crypto.randomUUID(),
  options?: { ideaId?: string; buildConfig?: BuildConfig },
): Build {
  const buildOrder = system.build.buildOrder
  const mvp = system.smallestRealVersion

  let sessions: BuildSession[] = buildOrder.slice(0, 3).map((step, index) =>
    session({
      number: index + 1,
      title: step,
      goal: system.nextActions[index] ?? step,
      whatToBuild: mvp[index] ?? step,
      whatNotToBuild:
        index === 0
          ? 'Extra features, integrations, polish'
          : index === 1
            ? 'Notifications, analytics, admin tools'
            : 'Payments, chat, advanced matching',
      aiInstruction:
        index === 0
          ? system.aiBuildPack.firstInstruction
          : `Focus on: ${step}. Product: ${system.whatYoureBuilding}`,
      checklist:
        index === 0
          ? system.aiBuildPack.testingChecklist.slice(0, 3)
          : ['Core flow works', 'User sees clear feedback', 'Nothing extra shipped'],
      doneCriteria:
        index === 0
          ? (system.nextActions[0] ?? 'The first milestone works for a real user.')
          : index === 1
            ? (system.nextActions[1] ?? 'The main user action works end-to-end.')
            : (system.nextActions[2] ?? 'Users can complete the core flow without help.'),
      notes: '',
      status: index === 0 ? 'in_progress' : 'not_started',
    }),
  )

  if (sessions.length === 0) {
    sessions.push(
      session({
        number: 1,
        title: 'First milestone',
        goal: system.nextActions[0] ?? 'Ship the smallest useful version.',
        whatToBuild: mvp[0] ?? system.whatYoureBuilding,
        whatNotToBuild: 'Extra features, integrations, polish',
        aiInstruction: system.aiBuildPack.firstInstruction,
        checklist: system.aiBuildPack.testingChecklist.slice(0, 3),
        doneCriteria: system.nextActions[0] ?? 'A real user can complete the core flow.',
        notes: '',
        status: 'in_progress',
      }),
    )
  }

  const decisions: Decision[] = [
    { id: crypto.randomUUID(), text: 'Web app first, no mobile', createdAt: new Date().toISOString() },
    {
      id: crypto.randomUUID(),
      text: system.risks.weakAssumptions[0] ?? 'No payments in V1',
      createdAt: new Date().toISOString(),
    },
    {
      id: crypto.randomUUID(),
      text: `Target user: ${system.product.targetUser.slice(0, 80)}…`,
      createdAt: new Date().toISOString(),
    },
    {
      id: crypto.randomUUID(),
      text: `Core loop: ${system.product.coreLoop}`,
      createdAt: new Date().toISOString(),
    },
  ]

  const workspace: BuildWorkspace = {
    currentMode: 'build',
    stage: 'building',
    buildReadiness: mockProgress(id + system.projectName),
    launchReadiness: Math.max(12, mockProgress(system.projectName) - 20),
    currentObjective: 'Build the onboarding flow.',
    nextAction: 'Generate Session 03 instructions for your AI builder.',
    blockers: [
      system.risks.validateFirst[0] ?? 'No database schema confirmed.',
      'GitHub repo not connected',
    ],
    recentDecision: 'Payments moved to V2.',
    momentum: '1 session in progress',
    scores: {
      clarity: 55,
      scopeControl: 48,
      shippingMomentum: 22,
      feedbackStrength: 10,
      launchReadiness: 18,
    },
    dailyCommand: {
      buildAction: 'Finish onboarding empty state',
      feedbackAction: 'Ask 3 builders if they understand the core loop',
      publicAction: 'Share what you cut from V1',
    },
    github: { status: 'disconnected' },
    publicMeta: {
      isPublic: false,
      slug: system.projectName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48),
      problem: system.product.coreProblem,
      tagline: system.launch.positioning,
      category: options?.buildConfig?.productType ?? 'SaaS',
      followerCount: 0,
      waitlistCount: 0,
      feedbackWanted: false,
      roadmap: system.build.featureMap.slice(0, 4),
    },
    launchChecklist: [
      { id: 'lc-1', label: 'Landing page live', done: false },
      { id: 'lc-2', label: 'Waitlist or signup working', done: false },
      { id: 'lc-3', label: 'First 10 users identified', done: false },
      { id: 'lc-4', label: 'Launch post drafted', done: false },
      { id: 'lc-5', label: 'DM outreach list ready', done: false },
      { id: 'lc-6', label: 'Product Hunt tagline ready', done: false },
      { id: 'lc-7', label: 'Post-launch feedback questions written', done: false },
    ],
    sessions,
    scope: {
      v1: mvp.map(scopeItem),
      later: system.build.featureMap.slice(3).map(scopeItem),
      killed: system.risks.weakAssumptions.slice(0, 2).map(scopeItem),
    },
    decisions,
    feedback: [],
    changelog: [
      {
        id: crypto.randomUUID(),
        date: new Date().toISOString(),
        whatChanged: 'Execution system generated from raw idea.',
        publicUpdate: `Started building ${system.projectName}.`,
      },
    ],
  }

  const draft: Build = {
    id,
    userId,
    name: system.projectName,
    originalIdea: system.originalIdea,
    ideaId: options?.ideaId,
    buildConfig: options?.buildConfig,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    executionSystem: system,
    workspace,
  }

  draft.workspace.studio = createInitialStudio(draft)

  return draft
}
