import type { BuildStage } from '../types/build'

export interface ExploreBuild {
  id: string
  slug: string
  name: string
  builder: string
  builderAvatar?: string
  stage: BuildStage
  description: string
  problem: string
  latestUpdate: string
  followers: number
  waitlistCount: number
  repoConnected: boolean
  feedbackWanted: boolean
  category: string
  updatedAt: string
  launchedAt?: string
}

export const EXPLORE_SECTIONS = [
  { id: 'trending', title: 'Trending Builds' },
  { id: 'new', title: 'New Builds' },
  { id: 'shipping', title: 'Shipping this week' },
  { id: 'launched', title: 'Recently launched' },
  { id: 'feedback', title: 'Looking for feedback' },
  { id: 'repo', title: 'Repo connected' },
] as const

export const EXPLORE_CATEGORIES = [
  'All',
  'AI tools',
  'SaaS',
  'Devtools',
  'Consumer',
  'Creator tools',
] as const

export const MOCK_EXPLORE_BUILDS: ExploreBuild[] = [
  {
    id: 'exp-1',
    slug: 'ship-log',
    name: 'ShipLog',
    builder: 'Sofia Reyes',
    stage: 'building',
    description: 'Daily build log for indie hackers who ship in public.',
    problem: 'Builders lose momentum when progress is invisible.',
    latestUpdate: 'Cut notifications from V1. Focusing on streak + public updates.',
    followers: 128,
    waitlistCount: 43,
    repoConnected: true,
    feedbackWanted: true,
    category: 'Devtools',
    updatedAt: '2026-06-04T12:00:00.000Z',
  },
  {
    id: 'exp-2',
    slug: 'focus-sprint',
    name: 'FocusSprint',
    builder: 'Marcus Chen',
    stage: 'testing',
    description: '25-minute sprints with accountability for remote founders.',
    problem: 'Deep work breaks when you build alone.',
    latestUpdate: 'Inviting 5 testers for the core sprint loop.',
    followers: 89,
    waitlistCount: 21,
    repoConnected: true,
    feedbackWanted: true,
    category: 'SaaS',
    updatedAt: '2026-06-03T09:00:00.000Z',
  },
  {
    id: 'exp-3',
    slug: 'launch-kit',
    name: 'LaunchKit',
    builder: 'Elena Vogt',
    stage: 'launching',
    description: 'Launch checklist + assets generator for first-time founders.',
    problem: 'Launch day chaos kills otherwise good products.',
    latestUpdate: 'Waitlist at 120. Preparing Product Hunt assets.',
    followers: 214,
    waitlistCount: 120,
    repoConnected: false,
    feedbackWanted: false,
    category: 'Creator tools',
    updatedAt: '2026-06-05T08:00:00.000Z',
  },
  {
    id: 'exp-4',
    slug: 'code-brief',
    name: 'CodeBrief',
    builder: 'Tom Walsh',
    stage: 'launched',
    description: 'Turn product specs into AI builder instructions.',
    problem: 'AI builders drift without structured context.',
    latestUpdate: 'Launched on Product Hunt. 340 signups in week one.',
    followers: 412,
    waitlistCount: 0,
    repoConnected: true,
    feedbackWanted: false,
    category: 'AI tools',
    updatedAt: '2026-06-01T16:00:00.000Z',
    launchedAt: '2026-05-28T10:00:00.000Z',
  },
  {
    id: 'exp-5',
    slug: 'waitlist-pulse',
    name: 'WaitlistPulse',
    builder: 'Ava Kim',
    stage: 'iterating',
    description: 'Simple waitlist pages with intent signals for pre-launch SaaS.',
    problem: 'Waitlists collect emails but not buying intent.',
    latestUpdate: 'V1.1: added "I would pay" signal on signup.',
    followers: 156,
    waitlistCount: 67,
    repoConnected: true,
    feedbackWanted: true,
    category: 'SaaS',
    updatedAt: '2026-06-05T14:00:00.000Z',
  },
  {
    id: 'exp-6',
    slug: 'repo-radar',
    name: 'RepoRadar',
    builder: 'Devon Park',
    stage: 'building',
    description: 'Weekly digest of what shipped in open-source repos you follow.',
    problem: 'Hard to track meaningful progress across many repos.',
    latestUpdate: 'Connected GitHub OAuth mock. Building digest engine.',
    followers: 73,
    waitlistCount: 18,
    repoConnected: true,
    feedbackWanted: false,
    category: 'Devtools',
    updatedAt: '2026-06-05T11:00:00.000Z',
  },
]
