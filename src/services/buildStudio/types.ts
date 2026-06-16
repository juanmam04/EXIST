import type { Build } from '../../types/build'
import type { StudioTemplate } from '../../types/studio'

export interface BuildContext {
  buildName: string
  originalIdea: string
  productType?: string
  modules?: string[]
  market?: string
  language?: string
  currency?: string
  stack?: string[]
}

export function mapProductType(productType?: string): StudioTemplate {
  switch (productType) {
    case 'marketplace':
      return 'marketplace'
    case 'ecommerce':
      return 'ecommerce'
    case 'ai-tool':
      return 'ai-tool'
    case 'directory':
      return 'directory'
    case 'booking':
      return 'booking'
    case 'landing':
      return 'landing'
    case 'community':
      return 'community'
    case 'job-board':
      return 'job-board'
    case 'dashboard':
      return 'dashboard'
    default:
      return 'saas'
  }
}

export function buildContextFromBuild(build: Build): BuildContext {
  return {
    buildName: build.name,
    originalIdea: build.originalIdea,
    productType: build.buildConfig?.productType,
    modules: build.buildConfig?.modules,
    market: build.buildConfig?.market || build.buildConfig?.country,
    language: build.buildConfig?.language,
    currency: build.buildConfig?.currency,
    stack: build.buildConfig?.stack,
  }
}
