import type { VercelRequest, VercelResponse } from '@vercel/node'
import { checkDbConnection, isDbConfigured } from '../server/db.js'
import { isGitHubConfigured } from '../server/github/config.js'

const MODEL = process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-4-6'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  const db = isDbConfigured() ? await checkDbConnection() : false
  res.status(200).json({
    ok: true,
    provider: 'anthropic',
    ai: Boolean(process.env.ANTHROPIC_API_KEY),
    model: MODEL,
    db,
    github: isGitHubConfigured(),
    preview: true,
    studioChatGuard: true,
    studioBatchAgent: true,
  })
}
