import type { VercelRequest, VercelResponse } from '@vercel/node'
import {
  getStudioAgentJob,
  studioAgentJobPublicView,
  tickStudioAgentJob,
} from '../../../../server/studioAgentJobs.js'
import { handleApiError, methodNotAllowed } from '../../../_lib.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    methodNotAllowed(res, 'GET')
    return
  }

  const jobId = req.query.jobId
  if (typeof jobId !== 'string' || !jobId.trim()) {
    res.status(400).json({ error: 'jobId required' })
    return
  }

  try {
    let job = getStudioAgentJob(jobId.trim())
    if (!job) {
      res.status(404).json({ error: 'Job not found or expired.' })
      return
    }

    if (job.status === 'running') {
      job = (await tickStudioAgentJob(job.id)) ?? job
    }

    res.status(200).json(studioAgentJobPublicView(job))
  } catch (error) {
    handleApiError(res, error, 'Studio agent job poll')
  }
}

export const config = {
  maxDuration: 60,
  memory: 1024,
}
