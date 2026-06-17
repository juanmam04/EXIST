import { ghApi } from './githubApiClient'

function delay(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

export async function createBranch(
  owner: string,
  repo: string,
  baseBranch: string,
  newBranch: string,
): Promise<{ branch: string; mock: boolean }> {
  const real = await ghApi<{ branch: string }>('/branches', {
    method: 'POST',
    body: JSON.stringify({ owner, repo, baseBranch, newBranch }),
  })
  if (real) return { branch: real.branch, mock: false }

  await delay(400)
  return { branch: newBranch, mock: true }
}

export async function getBranch(
  _owner: string,
  _repo: string,
  branch: string,
): Promise<{ name: string; sha?: string; mock: boolean }> {
  await delay(200)
  return { name: branch, mock: true }
}
