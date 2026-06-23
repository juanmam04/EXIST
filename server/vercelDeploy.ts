export interface DeployFile {
  path: string
  content: string
}

export interface VercelDeployResult {
  url: string
  deploymentId: string
  status: string
}

function projectUrlFromEnv(): string | undefined {
  const raw = process.env.VERCEL_PROJECT_URL?.trim()
  return raw?.replace(/\/$/, '')
}

export async function deployToVercel(
  buildName: string,
  files: DeployFile[],
): Promise<VercelDeployResult> {
  const hook = process.env.VERCEL_DEPLOY_HOOK_URL?.trim()
  if (hook) {
    const res = await fetch(hook, { method: 'POST' })
    if (!res.ok) {
      const text = await res.text().catch(() => '')
      throw new Error(`Vercel deploy hook failed (${res.status}): ${text.slice(0, 200)}`)
    }
    const base = projectUrlFromEnv() ?? ''
    return {
      url: base,
      deploymentId: 'deploy-hook',
      status: 'building',
    }
  }

  const token = process.env.VERCEL_TOKEN?.trim()
  const projectId = process.env.VERCEL_PROJECT_ID?.trim()
  const teamId = process.env.VERCEL_TEAM_ID?.trim()

  if (!token || !projectId) {
    throw new Error(
      'Deploy not configured. Set VERCEL_DEPLOY_HOOK_URL or VERCEL_TOKEN + VERCEL_PROJECT_ID in .env',
    )
  }

  const deploymentFiles = files.map((f) => ({
    file: f.path.replace(/^\/+/, ''),
    data: Buffer.from(f.content, 'utf8').toString('base64'),
    encoding: 'base64' as const,
  }))

  const url = new URL('https://api.vercel.com/v13/deployments')
  if (teamId) url.searchParams.set('teamId', teamId)

  const res = await fetch(url.toString(), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: buildName.toLowerCase().replace(/[^a-z0-9-]+/g, '-').slice(0, 48) || 'exist-build',
      project: projectId,
      files: deploymentFiles,
      target: 'production',
      projectSettings: {
        framework: 'vite',
        buildCommand: 'npm run build',
        outputDirectory: 'dist',
      },
    }),
  })

  const data = (await res.json().catch(() => ({}))) as {
    id?: string
    url?: string
    readyState?: string
    alias?: string[]
    error?: { message?: string }
  }

  if (!res.ok) {
    throw new Error(data.error?.message ?? `Vercel deploy failed (${res.status})`)
  }

  const deployUrl =
    data.url ? `https://${data.url}` : data.alias?.[0] ? `https://${data.alias[0]}` : projectUrlFromEnv() ?? ''

  return {
    url: deployUrl,
    deploymentId: data.id ?? 'unknown',
    status: data.readyState ?? 'building',
  }
}

export function isVercelDeployConfigured(): boolean {
  return Boolean(
    process.env.VERCEL_DEPLOY_HOOK_URL?.trim() ||
      (process.env.VERCEL_TOKEN?.trim() && process.env.VERCEL_PROJECT_ID?.trim()),
  )
}

export async function getDeploymentStatus(deploymentId: string): Promise<VercelDeployResult> {
  const token = process.env.VERCEL_TOKEN?.trim()
  const teamId = process.env.VERCEL_TEAM_ID?.trim()
  if (!token || !deploymentId || deploymentId === 'deploy-hook') {
    return {
      url: projectUrlFromEnv() ?? '',
      deploymentId,
      status: 'READY',
    }
  }

  const url = new URL(`https://api.vercel.com/v13/deployments/${deploymentId}`)
  if (teamId) url.searchParams.set('teamId', teamId)

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${token}` },
  })

  const data = (await res.json().catch(() => ({}))) as {
    id?: string
    url?: string
    readyState?: string
    alias?: string[]
  }

  if (!res.ok) {
    throw new Error(`Failed to fetch deployment status (${res.status})`)
  }

  const deployUrl =
    data.url ? `https://${data.url}` : data.alias?.[0] ? `https://${data.alias[0]}` : projectUrlFromEnv() ?? ''

  return {
    url: deployUrl,
    deploymentId: data.id ?? deploymentId,
    status: data.readyState ?? 'UNKNOWN',
  }
}
