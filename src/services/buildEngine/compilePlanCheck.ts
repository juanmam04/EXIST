import * as projectFiles from '../projectFiles/projectFileService'
import { bundleCloudPreview } from '../preview/cloudPreviewService'
import type { BuildPlan } from './types'

/** Merge plan ops onto current project files for compile check. */
function filesAfterPlan(buildId: string, plan: BuildPlan): Record<string, string> {
  const map = new Map<string, string>()
  for (const f of projectFiles.listFiles(buildId)) {
    map.set(f.path, f.content)
  }
  for (const op of plan.fileOperations) {
    if (op.type === 'delete') map.delete(op.path)
    else map.set(op.path, op.afterContent)
  }
  return Object.fromEntries(map)
}

export interface CompileCheckResult {
  ok: boolean
  error?: string
}

/** Bundle proposed files via server esbuild — blocks apply if project would not compile. */
export async function compilePlanCheck(
  buildId: string,
  plan: BuildPlan,
  title: string,
): Promise<CompileCheckResult> {
  const files = filesAfterPlan(buildId, plan)
  if (!files['src/main.tsx'] && !files['src/App.tsx']) {
    return { ok: true }
  }
  const result = await bundleCloudPreview(files, title)
  if (result.ok) return { ok: true }
  return { ok: false, error: result.error ?? 'compile_failed' }
}
