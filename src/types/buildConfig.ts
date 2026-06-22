export type ProductType =
  | 'saas'
  | 'marketplace'
  | 'ecommerce'
  | 'ai-tool'
  | 'directory'
  | 'booking'
  | 'community'
  | 'dashboard'
  | 'job-board'
  | 'landing'

export interface BuildConfig {
  ideaId?: string
  productType: ProductType
  country: string
  market: string
  language: string
  currency: string
  modules: string[]
  stack: string[]
  /** scratch = generate from idea; existing_repo = import GitHub project */
  source?: 'scratch' | 'existing_repo'
  repo?: {
    owner: string
    name: string
    fullName: string
    defaultBranch: string
  }
}

export const PRODUCT_TYPES: { id: ProductType; label: string }[] = [
  { id: 'saas', label: 'SaaS' },
  { id: 'marketplace', label: 'Marketplace' },
  { id: 'ecommerce', label: 'E-commerce' },
  { id: 'ai-tool', label: 'AI Tool' },
  { id: 'directory', label: 'Directory' },
  { id: 'booking', label: 'Booking' },
  { id: 'community', label: 'Community / Membership' },
  { id: 'dashboard', label: 'Dashboard / Internal tool' },
  { id: 'job-board', label: 'Job board' },
  { id: 'landing', label: 'Landing / Waitlist' },
]

export const BUILD_MODULES = [
  'Auth & accounts',
  'Payments & billing',
  'Admin panel',
  'Search & filters',
  'Notifications',
  'Analytics',
  'File uploads',
  'API integrations',
  'Multi-language',
  'Team workspaces',
] as const

export const STACK_OPTIONS = [
  'Next.js + Supabase',
  'Next.js + Prisma + Postgres',
  'React + Firebase',
  'Remix + Supabase',
  'T3 Stack (Next + tRPC)',
  'Astro + headless CMS',
] as const

export const COUNTRIES = [
  'Uruguay',
  'United States',
  'United Kingdom',
  'Spain',
  'Mexico',
  'Germany',
  'France',
  'Brazil',
  'Canada',
  'Global',
] as const

export const LANGUAGES = ['English', 'Spanish', 'French', 'German', 'Portuguese'] as const

export const CURRENCIES = ['USD', 'EUR', 'GBP', 'MXN', 'BRL', 'UYU'] as const
