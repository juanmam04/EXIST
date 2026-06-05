interface ExecutionSystemPayload {
  projectName: string
  originalIdea: string
  whatYoureBuilding: string
  smallestRealVersion: string[]
  nextActions: string[]
  product: {
    thesis: string
    targetUser: string
    coreProblem: string
    coreLoop: string
  }
  build: {
    featureMap: string[]
    screens: string[]
    dataModel: string[]
    buildOrder: string[]
  }
  launch: {
    positioning: string
    firstUsers: string
    channels: string[]
    firstLaunchPost: string
  }
  risks: {
    weakAssumptions: string[]
    whyItCouldFail: string[]
    validateFirst: string[]
  }
  aiBuildPack: {
    projectContext: string
    productRequirements: string[]
    buildSequence: string[]
    implementationRules: string[]
    firstInstruction: string
    testingChecklist: string[]
  }
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isStringArray(value: unknown, minLength = 1): value is string[] {
  return (
    Array.isArray(value) &&
    value.length >= minLength &&
    value.every((item) => isNonEmptyString(item))
  )
}

export function validateExecutionSystem(data: unknown): data is ExecutionSystemPayload {
  if (!data || typeof data !== 'object') return false

  const d = data as Record<string, unknown>

  if (!isNonEmptyString(d.projectName)) return false
  if (!isNonEmptyString(d.originalIdea)) return false
  if (!isNonEmptyString(d.whatYoureBuilding)) return false
  if (!isStringArray(d.smallestRealVersion, 3)) return false
  if (!isStringArray(d.nextActions, 3)) return false

  const product = d.product as Record<string, unknown>
  if (!product || typeof product !== 'object') return false
  if (!isNonEmptyString(product.thesis)) return false
  if (!isNonEmptyString(product.targetUser)) return false
  if (!isNonEmptyString(product.coreProblem)) return false
  if (!isNonEmptyString(product.coreLoop)) return false

  const build = d.build as Record<string, unknown>
  if (!build || typeof build !== 'object') return false
  if (!isStringArray(build.featureMap)) return false
  if (!isStringArray(build.screens)) return false
  if (!isStringArray(build.dataModel)) return false
  if (!isStringArray(build.buildOrder)) return false

  const launch = d.launch as Record<string, unknown>
  if (!launch || typeof launch !== 'object') return false
  if (!isNonEmptyString(launch.positioning)) return false
  if (!isNonEmptyString(launch.firstUsers)) return false
  if (!isStringArray(launch.channels)) return false
  if (!isNonEmptyString(launch.firstLaunchPost)) return false

  const risks = d.risks as Record<string, unknown>
  if (!risks || typeof risks !== 'object') return false
  if (!isStringArray(risks.weakAssumptions)) return false
  if (!isStringArray(risks.whyItCouldFail)) return false
  if (!isStringArray(risks.validateFirst)) return false

  const aiBuildPack = d.aiBuildPack as Record<string, unknown>
  if (!aiBuildPack || typeof aiBuildPack !== 'object') return false
  if (!isNonEmptyString(aiBuildPack.projectContext)) return false
  if (!isStringArray(aiBuildPack.productRequirements)) return false
  if (!isStringArray(aiBuildPack.buildSequence)) return false
  if (!isStringArray(aiBuildPack.implementationRules)) return false
  if (!isNonEmptyString(aiBuildPack.firstInstruction)) return false
  if (!isStringArray(aiBuildPack.testingChecklist)) return false

  return true
}

export type { ExecutionSystemPayload }
