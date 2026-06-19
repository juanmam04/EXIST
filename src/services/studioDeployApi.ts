import { apiUrl } from '../lib/api'

export interface VercelDeployResponse {
  url: string
  deploymentId: string
  status: string
}

export async function deployBuildToVercel(
  buildName: string,
  files: { path: string; content: string }[],
  userId: string,
): Promise<VercelDeployResponse> {
  const res = await fetch(apiUrl('/api/deploy/vercel'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-User-Id': userId },
    body: JSON.stringify({ buildName, files }),
  })
  const data = (await res.json().catch(() => ({}))) as VercelDeployResponse & { error?: string }
  if (!res.ok) throw new Error(data.error ?? 'Deploy failed')
  return data
}

export async function fetchDeployStatus(): Promise<{ configured: boolean; provider: string }> {
  const res = await fetch(apiUrl('/api/deploy/status'))
  if (!res.ok) return { configured: false, provider: 'vercel' }
  return res.json()
}

export async function fetchPreviewLogs(buildId: string): Promise<string[]> {
  const res = await fetch(apiUrl(`/api/preview/${buildId}/logs`))
  if (!res.ok) return []
  const data = (await res.json()) as { logs?: string[] }
  return data.logs ?? []
}
