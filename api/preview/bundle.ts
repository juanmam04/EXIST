import type { VercelRequest, VercelResponse } from '@vercel/node'
// Traced by Vercel NFT so react packages ship inside this serverless function.
import 'react'
import 'react/jsx-runtime'
import 'react-dom/client'
import 'react-router-dom'
import { readJsonBody, handleApiError, methodNotAllowed } from '../_lib.js'
import { bundlePreviewProject, buildPreviewHtml } from '../../server/preview/bundleProject.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    methodNotAllowed(res, 'POST')
    return
  }

  const body = readJsonBody<{
    files?: Record<string, string>
    title?: string
  }>(req)

  const files = body.files
  if (!files || typeof files !== 'object' || !Object.keys(files).length) {
    res.status(400).json({ error: 'files object required' })
    return
  }

  try {
    const { js, css } = await bundlePreviewProject({ files })
    const title = typeof body.title === 'string' ? body.title : 'Preview'
    res.status(200).json({
      ok: true,
      js,
      css,
      html: buildPreviewHtml(js, css, title),
    })
  } catch (error) {
    handleApiError(res, error, 'preview bundle')
  }
}
