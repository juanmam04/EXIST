/** Build Studio capabilities & honest limits — shown in UI, not marketing fluff. */

const viteEnv =
  typeof import.meta !== 'undefined' && import.meta.env
    ? import.meta.env
    : ({} as ImportMetaEnv)

export const STUDIO_CONSTRUCTION_STEP_MS = Number(viteEnv.VITE_STUDIO_CONSTRUCTION_STEP_MS ?? 520)
export const STUDIO_RUN_TIMEOUT_MS = Number(viteEnv.VITE_STUDIO_RUN_TIMEOUT_MS ?? 90_000)

export const STUDIO_CAPABILITIES = {
  projectFiles: true,
  fileBackedPreview: true,
  versionSnapshots: true,
  envAndExternalTracking: true,
  realGitHub: viteEnv.VITE_STUDIO_REAL_GITHUB === 'true',
  mockGitHub: viteEnv.VITE_STUDIO_REAL_GITHUB !== 'true',
  mockPublish: viteEnv.VITE_STUDIO_REAL_DEPLOY !== 'true',
  realDeploy: viteEnv.VITE_STUDIO_REAL_DEPLOY === 'true',
  cloudFileStorage: viteEnv.VITE_STUDIO_CLOUD_FILES !== 'false',
  llmFileGeneration: true, // AI agent is primary for build commands when files exist
} as const

export type StudioCapabilityKey = keyof typeof STUDIO_CAPABILITIES
