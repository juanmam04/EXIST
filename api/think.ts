import type { VercelRequest, VercelResponse } from '@vercel/node'
import type { ThinkIdeaDraft } from '../src/types/think.js'
import { parseThinkApiHistory } from '../src/lib/thinkHistory.js'
import { thinkWithAI } from '../server/think.js'
import { handleApiError, methodNotAllowed, readJsonBody } from './_lib.js'

function readIdeaDraft(value: unknown): ThinkIdeaDraft | undefined {
  if (!value || typeof value !== 'object') return undefined
  const d = value as ThinkIdeaDraft
  return {
    targetUser: typeof d.targetUser === 'string' ? d.targetUser : '',
    problem: typeof d.problem === 'string' ? d.problem : '',
    insight: typeof d.insight === 'string' ? d.insight : '',
    alternatives: typeof d.alternatives === 'string' ? d.alternatives : '',
    solution: typeof d.solution === 'string' ? d.solution : '',
    wedge: typeof d.wedge === 'string' ? d.wedge : '',
    mvp: typeof d.mvp === 'string' ? d.mvp : '',
    firstUsers: typeof d.firstUsers === 'string' ? d.firstUsers : '',
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    methodNotAllowed(res, 'POST')
    return
  }

  const body = readJsonBody<{
    input?: string
    language?: 'es' | 'en'
    locale?: string
    history?: unknown
    ideaDraft?: unknown
  }>(req)

  const input = typeof body.input === 'string' ? body.input.trim() : ''
  const language = body.language === 'es' ? 'es' : 'en'
  const locale = typeof body.locale === 'string' ? body.locale : language === 'es' ? 'es' : 'en'
  const history = parseThinkApiHistory(body.history)
  const ideaDraft = readIdeaDraft(body.ideaDraft)

  if (!input) {
    res.status(400).json({ error: 'Input is required.' })
    return
  }

  if (input.length > 2000) {
    res.status(400).json({ error: 'Message is too long. Keep it under 2000 characters.' })
    return
  }

  try {
    const response = await thinkWithAI(input, history, language, locale, ideaDraft)
    res.status(200).json(response)
  } catch (error) {
    handleApiError(res, error, 'Think')
  }
}
