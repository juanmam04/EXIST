import { listCloudBuildFiles } from './buildFilesRepository.js'
import { isDbConfigured } from './db.js'
import type { StudioAgentFile } from './studioAgent.js'

export async function resolveAgentFiles(
  buildId: string,
  userId: string | null | undefined,
  inlineFiles: StudioAgentFile[],
): Promise<StudioAgentFile[]> {
  const uid = userId?.trim() ?? ''
  if (buildId.trim() && uid && isDbConfigured()) {
    try {
      const cloud = await listCloudBuildFiles(buildId.trim(), uid)
      if (cloud.length > 0) {
        return cloud.map((f) => ({ path: f.path, content: f.content }))
      }
    } catch (error) {
      console.warn('[EXIST] Studio agent: cloud file load failed, using inline files:', error)
    }
  }
  return inlineFiles
}
