import type { Build, BuildSession, BuildStage, BuildWorkspace, Decision } from '../types/build'
import type { ExecutionSystem } from '../types/executionSystem'
import type {
  AdminActivityEvent,
  AdminFeedbackEntry,
  AdminMockLimits,
  AdminUserRow,
  AdminWaitlistEntry,
} from '../types/admin'

export const DEFAULT_MOCK_LIMITS: AdminMockLimits = {
  free: { buildSnapshots: 1, buildSessions: 1 },
  builder: {
    activeBuilds: 1,
    sessions: 'unlimited',
    decisionMemory: true,
    scopeControl: true,
    launchMode: true,
    feedbackToTasks: true,
  },
  studio: {
    activeBuilds: 3,
    advancedVersionHistory: true,
    publicUpdates: true,
    advancedExports: true,
  },
}

export const MOCK_USERS: AdminUserRow[] = [
  {
    id: 'mock-u-1',
    name: 'Sofia Reyes',
    email: 'sofia@buildfast.io',
    plan: 'free',
    builds: 1,
    sessions: 1,
    joined: '2026-03-12T10:00:00.000Z',
    lastActive: '2026-03-18T14:22:00.000Z',
    waitlist: 'Builder',
  },
  {
    id: 'mock-u-2',
    name: 'Marcus Chen',
    email: 'marcus@launchlab.dev',
    plan: 'free',
    builds: 1,
    sessions: 3,
    joined: '2026-02-28T08:30:00.000Z',
    lastActive: '2026-03-17T09:15:00.000Z',
    waitlist: '—',
  },
  {
    id: 'mock-u-3',
    name: 'Elena Vogt',
    email: 'elena@studio.co',
    plan: 'builder',
    builds: 1,
    sessions: 8,
    joined: '2026-01-15T16:00:00.000Z',
    lastActive: '2026-03-18T11:00:00.000Z',
    waitlist: 'Studio',
  },
]

export const MOCK_WAITLIST: AdminWaitlistEntry[] = [
  {
    id: 'mock-w-1',
    email: 'sofia@buildfast.io',
    name: 'Sofia Reyes',
    plan: 'builder',
    source: 'pricing',
    createdAt: '2026-03-14T12:00:00.000Z',
    status: 'new',
  },
  {
    id: 'mock-w-2',
    email: 'tom@sideproject.com',
    name: 'Tom Walsh',
    plan: 'builder',
    source: 'upgrade_modal',
    createdAt: '2026-03-16T18:30:00.000Z',
    status: 'new',
  },
  {
    id: 'mock-w-3',
    email: 'elena@studio.co',
    name: 'Elena Vogt',
    plan: 'studio',
    source: 'pricing',
    createdAt: '2026-03-10T09:00:00.000Z',
    status: 'contacted',
  },
]

export const MOCK_FEEDBACK: AdminFeedbackEntry[] = [
  {
    id: 'mock-f-1',
    userName: 'Sofia Reyes',
    userEmail: 'sofia@buildfast.io',
    buildName: 'GastoSnap',
    type: 'feature_request',
    message: 'I want to add payments.',
    createdAt: '2026-03-17T20:00:00.000Z',
    status: 'new',
  },
  {
    id: 'mock-f-2',
    userName: 'Marcus Chen',
    userEmail: 'marcus@launchlab.dev',
    buildName: 'BuildPair',
    type: 'blocker',
    message: 'Users drop off after signup — onboarding feels unclear.',
    createdAt: '2026-03-16T11:30:00.000Z',
    status: 'new',
  },
  {
    id: 'mock-f-3',
    userName: 'Elena Vogt',
    userEmail: 'elena@studio.co',
    buildName: 'FlowDesk',
    type: 'question',
    message: 'Should Session 02 include notifications or keep it manual?',
    createdAt: '2026-03-15T08:45:00.000Z',
    status: 'reviewed',
  },
]

function mockExecution(name: string, idea: string, what: string): ExecutionSystem {
  return {
    projectName: name,
    originalIdea: idea,
    whatYoureBuilding: what,
    smallestRealVersion: ['Core flow', 'User dashboard', 'Share link'],
    nextActions: ['Ship onboarding', 'Add feedback loop', 'Prepare launch'],
    product: {
      thesis: what,
      targetUser: 'Indie builders shipping side projects',
      coreProblem: 'Ideas stall without execution structure',
      coreLoop: 'Idea → session → ship → feedback',
    },
    build: {
      featureMap: ['Auth', 'Dashboard', 'Sessions', 'Launch page'],
      screens: ['Landing', 'Workspace', 'Settings'],
      dataModel: ['User', 'Build', 'Session'],
      buildOrder: ['Onboarding', 'Core workspace', 'Launch checklist'],
    },
    launch: {
      positioning: `${name} — ${what}`,
      firstUsers: 'Builders from indie communities',
      channels: ['Twitter/X', 'Product Hunt', 'Indie Hackers'],
      firstLaunchPost: `Shipped the first version of ${name}.`,
    },
    risks: {
      weakAssumptions: ['Users want structured sessions', 'Free tier is enough to convert'],
      whyItCouldFail: ['Too much setup before value', 'Competes with Notion'],
      validateFirst: ['Do users complete Session 01?', 'Will they pay for Session 02+?'],
    },
    aiBuildPack: {
      projectContext: what,
      productRequirements: ['Dark UI', 'Fast onboarding', 'Clear next action'],
      buildSequence: ['Scaffold app', 'Workspace tabs', 'Ask EXIST block'],
      implementationRules: ['Keep V1 minimal', 'No payments in V1'],
      firstInstruction: `Build the onboarding flow for ${name}.`,
      testingChecklist: ['User can sign up', 'First session loads', 'Scope is visible'],
    },
  }
}

function mockSession(n: number, title: string, status: BuildSession['status']): BuildSession {
  return {
    id: `mock-s-${n}`,
    number: n,
    title,
    goal: `Complete ${title.toLowerCase()}`,
    whatToBuild: title,
    whatNotToBuild: 'Extra polish, integrations',
    aiInstruction: `Implement ${title} for this build.`,
    checklist: ['Core flow works', 'User gets feedback'],
    doneCriteria: `${title} works for a real user.`,
    notes: '',
    status,
  }
}

function mockPlatformFields(
  stage: BuildStage,
  slug: string,
): Pick<
  BuildWorkspace,
  'stage' | 'momentum' | 'scores' | 'dailyCommand' | 'github' | 'publicMeta' | 'launchChecklist'
> {
  return {
    stage,
    momentum: '2 sessions this week',
    scores: {
      clarity: 58,
      scopeControl: 52,
      shippingMomentum: 44,
      feedbackStrength: 22,
      launchReadiness: 35,
    },
    dailyCommand: {
      buildAction: 'Ship the next session milestone',
      feedbackAction: 'Ask one user about the core loop',
      publicAction: 'Share a progress update',
    },
    github: { status: 'disconnected' },
    publicMeta: {
      isPublic: false,
      slug,
      problem: 'Mock problem statement',
      tagline: 'Mock tagline',
      category: 'SaaS',
      followerCount: 0,
      waitlistCount: 0,
      feedbackWanted: false,
      roadmap: [],
    },
    launchChecklist: [
      { id: 'lc-1', label: 'Landing page live', done: false },
      { id: 'lc-2', label: 'Launch post drafted', done: false },
    ],
  }
}

export const MOCK_BUILDS: Build[] = [
  {
    id: 'mock-b-1',
    userId: 'mock-u-1',
    name: 'GastoSnap',
    originalIdea: 'App to scan receipts and track spending for freelancers in Spain',
    createdAt: '2026-03-12T10:05:00.000Z',
    updatedAt: '2026-03-18T14:22:00.000Z',
    executionSystem: mockExecution(
      'GastoSnap',
      'App to scan receipts and track spending for freelancers in Spain',
      'Receipt scanner + monthly spending dashboard for Spanish freelancers',
    ),
    workspace: {
      currentMode: 'build',
      buildReadiness: 62,
      launchReadiness: 28,
      currentObjective: 'Finish receipt upload flow',
      nextAction: 'Generate Session 02 — categorization rules',
      blockers: ['OCR accuracy on faded receipts'],
      recentDecision: 'Web-first, mobile later',
      ...mockPlatformFields('building', 'gastosnap'),
      sessions: [
        mockSession(1, 'Receipt upload + OCR', 'done'),
        mockSession(2, 'Category rules', 'in_progress'),
      ],
      scope: {
        v1: [{ id: 'sc1', text: 'Upload receipt photo' }, { id: 'sc2', text: 'Auto-categorize' }],
        later: [{ id: 'sc3', text: 'Bank sync' }],
        killed: [{ id: 'sc4', text: 'Multi-currency' }],
      },
      decisions: [
        { id: 'd1', text: 'Target freelancers in Spain only', createdAt: '2026-03-12T11:00:00.000Z' },
        { id: 'd2', text: 'No bank sync in V1', createdAt: '2026-03-13T09:00:00.000Z' },
      ] as Decision[],
      feedback: [],
      changelog: [],
    },
  },
  {
    id: 'mock-b-2',
    userId: 'mock-u-2',
    name: 'BuildPair',
    originalIdea: 'Match indie hackers for accountability pairs and weekly check-ins',
    createdAt: '2026-02-28T09:00:00.000Z',
    updatedAt: '2026-03-17T09:20:00.000Z',
    executionSystem: mockExecution(
      'BuildPair',
      'Match indie hackers for accountability pairs and weekly check-ins',
      'Weekly accountability pairs for indie hackers shipping in public',
    ),
    workspace: {
      currentMode: 'launch',
      buildReadiness: 78,
      launchReadiness: 55,
      currentObjective: 'Prepare launch post and first 20 users',
      nextAction: 'Draft Product Hunt listing',
      blockers: ['Matching algorithm feels too random'],
      recentDecision: 'Manual matching for first 50 users',
      ...mockPlatformFields('launching', 'buildpair'),
      sessions: [
        mockSession(1, 'Signup + profile', 'done'),
        mockSession(2, 'Pair matching', 'done'),
        mockSession(3, 'Weekly check-in flow', 'in_progress'),
      ],
      scope: {
        v1: [{ id: 'sc5', text: 'Profile + goals' }, { id: 'sc6', text: 'Weekly check-in' }],
        later: [{ id: 'sc7', text: 'Slack integration' }],
        killed: [{ id: 'sc8', text: 'Video calls' }],
      },
      decisions: [
        { id: 'd3', text: 'Manual matching for V1', createdAt: '2026-03-01T10:00:00.000Z' },
      ] as Decision[],
      feedback: [],
      changelog: [],
    },
  },
  {
    id: 'mock-b-3',
    userId: 'mock-u-3',
    name: 'FlowDesk',
    originalIdea: 'Client portal for freelance designers — approvals, files, invoices',
    createdAt: '2026-01-20T14:00:00.000Z',
    updatedAt: '2026-03-18T11:00:00.000Z',
    executionSystem: mockExecution(
      'FlowDesk',
      'Client portal for freelance designers — approvals, files, invoices',
      'Minimal client portal: file uploads, approval threads, simple invoices',
    ),
    workspace: {
      currentMode: 'iterate',
      buildReadiness: 88,
      launchReadiness: 72,
      currentObjective: 'Turn feedback into Session 04 tasks',
      nextAction: 'Review user feedback from beta',
      blockers: [],
      recentDecision: 'Invoices moved to Studio tier feature',
      ...mockPlatformFields('iterating', 'flowdesk'),
      sessions: [
        mockSession(1, 'Client login + files', 'done'),
        mockSession(2, 'Approval threads', 'done'),
        mockSession(3, 'Invoice preview', 'done'),
        mockSession(4, 'Feedback → tasks', 'in_progress'),
      ],
      scope: {
        v1: [{ id: 'sc9', text: 'File sharing' }, { id: 'sc10', text: 'Approvals' }],
        later: [{ id: 'sc11', text: 'Stripe invoices' }],
        killed: [],
      },
      decisions: [
        { id: 'd4', text: 'Designers only, not agencies', createdAt: '2026-01-22T08:00:00.000Z' },
      ] as Decision[],
      feedback: [],
      changelog: [],
    },
  },
]

export const MOCK_ACTIVITY: AdminActivityEvent[] = [
  {
    id: 'mock-a-1',
    type: 'build_created',
    label: 'User created a Build',
    userEmail: 'sofia@buildfast.io',
    buildName: 'GastoSnap',
    createdAt: '2026-03-12T10:05:00.000Z',
  },
  {
    id: 'mock-a-2',
    type: 'waitlist_joined',
    label: 'User joined Builder waitlist',
    userEmail: 'tom@sideproject.com',
    createdAt: '2026-03-16T18:30:00.000Z',
  },
  {
    id: 'mock-a-3',
    type: 'ask_exist',
    label: 'User asked EXIST a question',
    userEmail: 'marcus@launchlab.dev',
    buildName: 'BuildPair',
    createdAt: '2026-03-17T09:20:00.000Z',
  },
  {
    id: 'mock-a-4',
    type: 'free_limit_hit',
    label: 'User hit Free limit',
    userEmail: 'sofia@buildfast.io',
    createdAt: '2026-03-18T14:22:00.000Z',
  },
  {
    id: 'mock-a-5',
    type: 'session_generated',
    label: 'User generated a Build Session',
    userEmail: 'elena@studio.co',
    buildName: 'FlowDesk',
    createdAt: '2026-03-18T11:00:00.000Z',
  },
]
