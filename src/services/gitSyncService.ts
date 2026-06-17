/**
 * @deprecated Import from `services/github` — thin re-export for backward compatibility.
 */
import type { StudioGitSync } from '../types/studio'
import type { PrData, CommitData, GitActivity } from './github/githubSyncService'

export {
  branchNameFromCommand,
  commitMessageFromCommand,
  prDescriptionFromVersion,
  markVersionSynced,
  getLatestGitHubActivity,
} from './github/githubSyncService'

export type { PrData, CommitData, GitActivity }

function delay(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

export async function createBranch(
  _buildId: string,
  branchName: string,
): Promise<{ branch: string; mock: boolean }> {
  await delay(400)
  return { branch: branchName, mock: true }
}

export async function commitChanges(
  _buildId: string,
  data: CommitData,
): Promise<{ hash: string; branch: string; mock: boolean }> {
  await delay(600)
  const hash = `mock_${Date.now().toString(36)}`
  return { hash, branch: data.branch, mock: true }
}

export async function createPullRequest(
  _buildId: string,
  data: PrData,
): Promise<{ url: string; number: number; branch: string; mock: boolean }> {
  await delay(800)
  const num = Math.floor(Math.random() * 900) + 100
  return {
    url: `https://github.com/exist-demo/repo/pull/${num}`,
    number: num,
    branch: data.branch,
    mock: true,
  }
}

export async function commitToMain(
  _buildId: string,
  _data: CommitData,
): Promise<{ hash: string; mock: boolean }> {
  await delay(700)
  return { hash: `mock_main_${Date.now().toString(36)}`, mock: true }
}

export function getRepoStatus(gitSync: StudioGitSync): StudioGitSync['status'] {
  return gitSync.status
}
