import type { VercelRequest, VercelResponse } from '@vercel/node'
import { deployToVercel, getDeploymentStatus } from '../../server/vercelDeploy.js'
import { handleApiError, methodNotAllowed, readJsonBody } from '../_lib.js'
import { readUserId } from '../_userId.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') {
    const deploymentId = typeof req.query.deploymentId === 'string' ? req.query.deploymentId : ''
    if (!deploymentId) {
      res.status(400).json({ error: 'deploymentId required' })
      return
    }
    try {
      const result = await getDeploymentStatus(deploymentId)
      res.status(200).json(result)
    } catch (error) {
      handleApiError(res, error, 'Vercel deployment status')
    }
    return
  }

  if (req.method !== 'POST') {
    methodNotAllowed(res, 'POST, GET')
    return
  }

  const userId = readUserId(req)
  if (!userId) {
    res.status(401).json({ error: 'Missing X-User-Id header.' })
    return
  }

  const body = readJsonBody<{
    buildName?: string
    files?: { path: string; content: string }[]
  }>(req)

  const buildName = typeof body.buildName === 'string' ? body.buildName : 'exist-build'
  const files = body.files

  if (!Array.isArray(files) || files.length === 0) {
    res.status(400).json({ error: 'files array required' })
    return
  }

  if (files.length > 100) {
    res.status(400).json({ error: 'Too many files (max 100)' })
    return
  }

  try {
    const result = await deployToVercel(buildName, files)
    res.status(200).json(result)
  } catch (error) {
    handleApiError(res, error, 'Vercel deploy')
  }
}
