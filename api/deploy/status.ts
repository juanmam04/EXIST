import type { VercelRequest, VercelResponse } from '@vercel/node'
import { isVercelDeployConfigured } from '../../server/vercelDeploy.js'
import { methodNotAllowed } from '../_lib.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    methodNotAllowed(res, 'GET')
    return
  }

  res.status(200).json({
    configured: isVercelDeployConfigured(),
    provider: 'vercel',
  })
}
