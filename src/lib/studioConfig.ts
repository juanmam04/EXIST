/** Build Studio capabilities & honest limits — shown in UI, not marketing fluff. */

const viteEnv =
  typeof import.meta !== 'undefined' && import.meta.env
    ? import.meta.env
    : ({} as ImportMetaEnv)

export const STUDIO_CONSTRUCTION_STEP_MS = Number(viteEnv.VITE_STUDIO_CONSTRUCTION_STEP_MS ?? 520)

export const STUDIO_CAPABILITIES = {
  projectFiles: true,
  fileBackedPreview: true,
  versionSnapshots: true,
  envAndExternalTracking: true,
  realGitHub: viteEnv.VITE_STUDIO_REAL_GITHUB === 'true',
  mockGitHub: viteEnv.VITE_STUDIO_REAL_GITHUB !== 'true',
  mockPublish: true,
  realDeploy: false,
  cloudFileStorage: false,
  llmFileGeneration: false,
} as const

export type StudioCapabilityKey = keyof typeof STUDIO_CAPABILITIES
