export type ProjectFileSource = 'exist' | 'user' | 'system'

export interface ProjectFile {
  path: string
  content: string
  language: string
  createdAt: string
  updatedAt: string
  generatedBy: ProjectFileSource
  versionId?: string
}

export interface ProjectFileSnapshot {
  id: string
  buildId: string
  files: ProjectFile[]
  createdAt: string
  reason: string
  command: string
  versionId?: string
}

export interface AppConfigModel {
  appName: string
  tagline: string
  productType: string
  locale: 'es' | 'en'
  currency?: string
  market?: string
  modules: {
    auth: boolean
    payments: boolean
    paymentsProvider: 'stripe' | 'mercadopago' | null
    admin: boolean
    reviews: boolean
    search: boolean
    cart: boolean
    booking: boolean
    database: boolean
    deploy: boolean
    analytics: boolean
  }
  theme: {
    accentColor: string
    backgroundColor?: string
    style: 'default' | 'premium' | 'minimal' | 'bold' | 'glass'
    mode: 'dark' | 'light'
    interactiveBackground?: boolean
  }
  navItems: { id: string; label: string; path: string }[]
  copy: {
    headline: string
    subheadline: string
    primaryCta: string
  }
  stack?: string[]
}
