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
  _owner: string,
  _repo: string,
  path: string,
  _content: string,
  _message: string,
  _branch?: string,
): Promise<{ path: string; mock: boolean }> {
  await delay(300)
  return { path, mock: true }
}

export async function getTree(_owner: string, _repo: string, _branch?: string): Promise<string[]> {
  await delay(200)
  return []
}

export async function commitMultipleFiles(
  _owner: string,
  _repo: string,
  _files: FileChange[],
  branch: string,
  message: string,
): Promise<{ sha: string; branch: string; message: string; mock: boolean }> {
  await delay(600)
  return {
    sha: `mock_${Date.now().toString(36)}`,
    branch,
    message,
    mock: true,
  }
}
