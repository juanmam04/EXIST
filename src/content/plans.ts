export interface PlanDefinition {
  id: 'free' | 'builder' | 'studio'
  name: string
  price: string
  priceNote?: string
  description: string
  features: string[]
  badge?: string
  highlighted?: boolean
  comingSoon?: boolean
}

export const PLANS: PlanDefinition[] = [
  {
    id: 'free',
    name: 'Free',
    price: '$0',
    description: 'For exploring an idea.',
    features: [
      '1 Build snapshot',
      '1 Build session',
      'Basic overview',
      'Smallest real MVP',
      'Next actions',
    ],
  },
  {
    id: 'builder',
    name: 'Builder',
    price: '$12',
    priceNote: '/month',
    badge: 'Best for active builders',
    description: 'For turning one important idea into a shipped product.',
    highlighted: true,
    features: [
      '1 active Build',
      'Unlimited Build Sessions',
      'Ask EXIST about your Build',
      'Decision Memory',
      'Scope Control',
      'AI Build Pack',
      'Launch Mode',
      'Feedback → Tasks',
      'Changelog',
      'Weekly execution review',
    ],
  },
  {
    id: 'studio',
    name: 'Studio',
    price: '$29',
    priceNote: '/month',
    badge: 'Coming soon',
    description: 'For builders managing multiple serious builds.',
    comingSoon: true,
    features: [
      '3 active Builds',
      'Advanced version history',
      'Multiple launch plans',
      'Public build updates',
      'Advanced exports',
      'Priority features',
    ],
  },
]
