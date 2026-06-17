import { ghApi } from './githubApiClient'

function delay(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

export interface FileChange {
  path: string
  content: string
}

export async function getFile(
  _owner: string,
  _repo: string,
  _path: string,
  _branch?: string,
): Promise<string | null> {
  await delay(200)
  return null
}

export async function createOrUpdateFile(
  owner: string,
  repo: string,
  path: string,
  content: string,
  message: string,
  branch?: string,
): Promise<{ path: string; mock: boolean }> {
  const result = await commitMultipleFiles(owner, repo, [{ path, content }], branch ?? 'main', message)
  return { path, mock: result.mock }
}

export async function getTree(_owner: string, _repo: string, _branch?: string): Promise<string[]> {
  await delay(200)
  return []
}

export async function commitMultipleFiles(
  owner: string,
  repo: string,
  files: FileChange[],
  branch: string,
  message: string,
): Promise<{ sha: string; branch: string; message: string; mock: boolean; url?: string }> {
  const real = await ghApi<{ sha: string; branch: string; message: string; url: string; mock: boolean }>(
    '/commits',
    {
      method: 'POST',
      body: JSON.stringify({ owner, repo, branch, message, files }),
    },
  )
  if (real) return real

  await delay(600)
  return {
    sha: `mock_${Date.now().toString(36)}`,
    branch,
    message,
    mock: true,
  }
}
