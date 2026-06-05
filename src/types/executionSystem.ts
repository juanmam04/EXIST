export interface ProductSection {
  thesis: string
  targetUser: string
  coreProblem: string
  coreLoop: string
}

export interface BuildSection {
  featureMap: string[]
  screens: string[]
  dataModel: string[]
  buildOrder: string[]
}

export interface LaunchSection {
  positioning: string
  firstUsers: string
  channels: string[]
  firstLaunchPost: string
}

export interface RisksSection {
  weakAssumptions: string[]
  whyItCouldFail: string[]
  validateFirst: string[]
}

export interface AIBuildPackSection {
  projectContext: string
  productRequirements: string[]
  buildSequence: string[]
  implementationRules: string[]
  firstInstruction: string
  testingChecklist: string[]
}

export interface ExecutionSystem {
  projectName: string
  originalIdea: string
  whatYoureBuilding: string
  smallestRealVersion: string[]
  nextActions: string[]
  product: ProductSection
  build: BuildSection
  launch: LaunchSection
  risks: RisksSection
  aiBuildPack: AIBuildPackSection
}

export type DeepSectionId = 'product' | 'build' | 'launch' | 'risks' | 'aiBuildPack'
