import type {
  BuildContext,
  BuilderToolResult,
  CommitData,
  PullRequestData,
  VisualStyleExtraction,
  VirtualProjectFile,
} from '../../types/buildAgent'
import type { StudioState, StudioVersion } from '../../types/studio'
import type { Build } from '../../types/build'
import { extractVisualStyle } from './imageAnalysisService'

/** Builder tool interfaces — mock adapters today, real sandbox later */

export function readProjectState(_buildId: string, build: Build): BuilderToolResult<StudioState> {
  const studio = build.workspace.studio
  if (!studio) return { ok: false, error: 'Studio not initialized' }
  return { ok: true, data: studio }
}

export function updateProjectState(
  _buildId: string,
  patch: Partial<StudioState>,
  current: StudioState,
): BuilderToolResult<StudioState> {
  return { ok: true, data: { ...current, ...patch } }
}

export function listFiles(studio: StudioState): BuilderToolResult<VirtualProjectFile[]> {
  return { ok: true, data: studio.files }
}

export function readFile(studio: StudioState, path: string): BuilderToolResult<VirtualProjectFile> {
  const file = studio.files.find((f) => f.path === path)
  if (!file) return { ok: false, error: `File not found: ${path}` }
  return { ok: true, data: file }
}

export function writeFile(
  studio: StudioState,
  path: string,
  content: string,
): BuilderToolResult<VirtualProjectFile[]> {
  const now = new Date().toISOString()
  const existing = studio.files.findIndex((f) => f.path === path)
  const next = [...studio.files]
  const entry = { path, content, updatedAt: now }
  if (existing >= 0) next[existing] = entry
  else next.push(entry)
  return { ok: true, data: next }
}

export function searchFiles(studio: StudioState, query: string): BuilderToolResult<VirtualProjectFile[]> {
  const q = query.toLowerCase()
  return {
    ok: true,
    data: studio.files.filter((f) => f.path.toLowerCase().includes(q) || f.content.toLowerCase().includes(q)),
  }
}

export function runBuild(_buildId: string): BuilderToolResult<{ success: boolean; durationMs: number }> {
  return { ok: true, data: { success: true, durationMs: 420 } }
}

export function runTypecheck(studio: StudioState): BuilderToolResult<{ errors: string[] }> {
  return { ok: true, data: { errors: studio.previewErrors } }
}

export function readLogs(_buildId: string): BuilderToolResult<string[]> {
  return {
    ok: true,
    data: ['[build] Preview compiled', '[studio] Blocks rendered', '[agent] Ready'],
  }
}

export function readPreviewErrors(studio: StudioState): BuilderToolResult<string[]> {
  return { ok: true, data: studio.previewErrors }
}

export function refreshPreview(_buildId: string): BuilderToolResult<{ refreshed: boolean }> {
  return { ok: true, data: { refreshed: true } }
}

export function createVersion(
  studio: StudioState,
  version: StudioVersion,
): BuilderToolResult<StudioState> {
  return {
    ok: true,
    data: {
      ...studio,
      versions: [version, ...studio.versions].slice(0, 30),
      activeVersionId: version.id,
      gitStatus: {
        ...studio.gitStatus,
        synced: false,
        pendingChanges: studio.gitStatus.pendingChanges + 1,
      },
    },
  }
}

export function restoreVersion(studio: StudioState, versionId: string): BuilderToolResult<StudioState> {
  if (!studio.versions.some((v) => v.id === versionId)) {
    return { ok: false, error: 'Version not found' }
  }
  return { ok: true, data: { ...studio, activeVersionId: versionId } }
}

export async function analyzeImage(
  _imageDataUrl: string,
  prompt: string,
  context: BuildContext,
): Promise<BuilderToolResult<{ summary: string }>> {
  return {
    ok: true,
    data: {
      summary: `Image analyzed for ${context.buildName}: ${prompt.slice(0, 80)}`,
    },
  }
}

export function extractDesignSystemFromImage(
  _imageDataUrl: string,
): BuilderToolResult<VisualStyleExtraction> {
  return { ok: true, data: extractVisualStyle('design-reference', 'premium dark saas') }
}

export function createGitBranch(
  studio: StudioState,
  branchName: string,
): BuilderToolResult<StudioState> {
  return {
    ok: true,
    data: {
      ...studio,
      gitStatus: { ...studio.gitStatus, branch: branchName, synced: false },
    },
  }
}

export function createPullRequest(
  studio: StudioState,
  data: PullRequestData,
): BuilderToolResult<StudioState> {
  return {
    ok: true,
    data: {
      ...studio,
      gitStatus: {
        ...studio.gitStatus,
        synced: false,
        prStatus: 'open',
        prUrl: `https://github.com/exist-builds/${data.branch}/pull/1`,
        branch: data.branch,
      },
    },
  }
}

export function commitToMain(studio: StudioState, data: CommitData): BuilderToolResult<StudioState> {
  return {
    ok: true,
    data: {
      ...studio,
      gitStatus: {
        ...studio.gitStatus,
        synced: true,
        pendingChanges: 0,
        lastCommitMessage: data.message,
        prStatus: 'merged',
      },
    },
  }
}

/** Future-ready: compare current preview vs reference */
export async function captureCurrentPreviewScreenshot(
  _buildId: string,
): Promise<BuilderToolResult<{ dataUrl: string; capturedAt: string }>> {
  return {
    ok: true,
    data: {
      dataUrl: '',
      capturedAt: new Date().toISOString(),
    },
  }
}

export function buildContextFromBuild(build: Build): BuildContext {
  return {
    buildId: build.id,
    buildName: build.name,
    originalIdea: build.originalIdea,
    productType: build.buildConfig?.productType,
    modules: build.buildConfig?.modules,
    stack: build.buildConfig?.stack,
  }
}
