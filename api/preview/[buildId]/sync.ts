import type { VercelRequest, VercelResponse } from '@vercel/node'
import { readJsonBody } from '../../_lib.js'
import { syncPreview } from '../../../server/preview/previewManager.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  if (process.env.VERCEL === '1' && process.env.VERCEL_ENV === 'production') {
    res.status(503).json({
      error: 'local_server_required',
      hint: 'Run npm run dev on your machine and open http://localhost:5173',
    })
    return
  }

  const buildId = req.query.buildId
  if (typeof buildId !== 'string' || !buildId.trim()) {
    res.status(400).json({ error: 'buildId required' })
    return
  }

  const body = readJsonBody<{ files?: { path: string; content: string }[] }>(req)
  const files = body.files
  if (!Array.isArray(files) || files.length === 0) {
    res.status(400).json({ error: 'files array required' })
    return
  }

  try {
    const result = await syncPreview({ buildId, files })
    if (!result.ok) {
      res.status(500).json({ error: result.error ?? 'Preview sync failed' })
      return
    }
    res.status(200).json(result)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Preview sync failed'
    res.status(500).json({ error: message })
  }
}
