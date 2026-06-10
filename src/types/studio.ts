export type StudioTemplate = 'saas' | 'marketplace' | 'ecommerce' | 'ai-tool' | 'directory'

export interface StudioBlock {
  id: string
  type: 'nav' | 'hero' | 'features' | 'pricing' | 'auth' | 'payments' | 'admin' | 'cta' | 'footer'
  title: string
  subtitle?: string
  items?: string[]
  cta?: string
}

export interface StudioVersion {
  id: string
  command: string
  summary: string
  blocks: StudioBlock[]
  createdAt: string
}

export interface StudioState {
  template: StudioTemplate
  versions: StudioVersion[]
  activeVersionId: string
}

export const STUDIO_TEMPLATES: { id: StudioTemplate; label: string }[] = [
  { id: 'saas', label: 'SaaS' },
  { id: 'marketplace', label: 'Marketplace' },
  { id: 'ecommerce', label: 'E-commerce' },
  { id: 'ai-tool', label: 'AI Tool' },
  { id: 'directory', label: 'Directory' },
]
