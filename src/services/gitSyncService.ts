import type { StudioChange, StudioGitSync, StudioVersion } from '../types/studio'

export interface PrData {
  title: string
  description: string
  branch: string
  command: string
  changes: StudioChange[]
  versionNumber: number
  envRequired: string[]
  externalRequired: string[]
}

export interface CommitData {
  message: string
  branch: string
  changes: StudioChange[]
}

export interface GitActivity {
  type: 'branch' | 'commit' | 'pr' | 'deploy'
  message: string
  timestamp: string
  url?: string
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40)
}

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

export function getLatestGitHubActivity(gitSync: StudioGitSync): GitActivity[] {
  const activities: GitActivity[] = []
  if (gitSync.latestCommit) {
    activities.push({
      type: 'commit',
      message: gitSync.latestCommit,
      timestamp: new Date().toISOString(),
    })
  }
  for (const pr of gitSync.openPrs) {
    activities.push({
      type: 'pr',
      message: pr.title,
      timestamp: new Date().toISOString(),
      url: pr.url,
    })
  }
  if (gitSync.deployPreviewUrl) {
    activities.push({
      type: 'deploy',
      message: `Deploy preview: ${gitSync.deployStatus ?? 'pending'}`,
      timestamp: new Date().toISOString(),
      url: gitSync.deployPreviewUrl,
    })
  }
  return activities
}

export function branchNameFromCommand(command: string): string {
  return `exist/${slugify(command) || 'update'}`
}

export function commitMessageFromCommand(command: string): string {
  const cleaned = command.trim()
  if (!cleaned) return 'Update app from EXIST Studio'
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1)
}

export function prDescriptionFromVersion(version: StudioVersion, envRequired: string[], externalRequired: string[]): string {
  return [
    `## User prompt\n${version.command}`,
    `## Summary\n${version.summary}`,
    `## Changes\n${version.changes.map((c) => `- ${c.label} (${c.area})`).join('\n')}`,
    `## Testing checklist\n- [ ] Preview matches expected UI\n- [ ] Auth flow works (if enabled)\n- [ ] Payments test mode (if enabled)`,
    envRequired.length ? `## Environment variables required\n${envRequired.map((e) => `- ${e}`).join('\n')}` : '',
    externalRequired.length ? `## External setup required\n${externalRequired.map((e) => `- ${e}`).join('\n')}` : '',
    `## EXIST version\nv${version.number} — ${version.id}`,
  ]
    .filter(Boolean)
    .join('\n\n')
}

export function markVersionSynced(
  gitSync: StudioGitSync,
  versionId: string,
  patch: Partial<StudioGitSync>,
): StudioGitSync {
  return {
    ...gitSync,
    ...patch,
    unsyncedVersionIds: gitSync.unsyncedVersionIds.filter((id) => id !== versionId),
    status: patch.status ?? 'pr_created',
  }
}
