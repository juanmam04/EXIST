import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { generateWithAI } from './generate.js'
import { generateNameOptions } from './generateName.js'
import { checkDbConnection, isDbConfigured } from './db.js'
import {
  deleteAllBuilds,
  insertBuild,
  listBuilds,
  resetDatabase,
  updateBuildRecord,
  upsertUser,
} from './buildsRepository.js'
import { requireUserId, type AuthedRequest } from './authMiddleware.js'
import type { Build } from '../src/types/build.js'
import type { User } from '../src/types/user.js'

const app = express()
const PORT = Number(process.env.PORT) || 3001
const MODEL = process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-4-6'

app.use(cors())
app.use(express.json({ limit: '512kb' }))

function dbUnavailable(res: express.Response) {
  res.status(503).json({ error: 'Database not configured or unavailable.' })
}

app.get('/api/health', async (_req, res) => {
  const db = isDbConfigured() ? await checkDbConnection() : false
  res.json({
    ok: true,
    provider: 'anthropic',
    ai: Boolean(process.env.ANTHROPIC_API_KEY),
    model: MODEL,
    db,
  })
})

app.post('/api/generate', async (req, res) => {
  const idea = typeof req.body?.idea === 'string' ? req.body.idea.trim() : ''

  if (!idea) {
    res.status(400).json({ error: 'Idea is required.' })
    return
  }

  if (idea.length > 2000) {
    res.status(400).json({ error: 'Idea is too long. Keep it under 2000 characters.' })
    return
  }

  try {
    const system = await generateWithAI(idea)
    res.json(system)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Generation failed.'
    console.error('[EXIST] Generation error:', message)
    res.status(500).json({ error: message })
  }
})

app.post('/api/generate-name', async (req, res) => {
  const idea = typeof req.body?.idea === 'string' ? req.body.idea.trim() : ''
  const context = typeof req.body?.context === 'string' ? req.body.context.trim() : undefined
  const excludeRaw = req.body?.excludeNames
  const excludeNames = Array.isArray(excludeRaw)
    ? excludeRaw.filter((n): n is string => typeof n === 'string')
    : []

  if (!idea) {
    res.status(400).json({ error: 'Idea is required.' })
    return
  }

  if (idea.length > 2000) {
    res.status(400).json({ error: 'Idea is too long. Keep it under 2000 characters.' })
    return
  }

  try {
    const names = await generateNameOptions(idea, { context, excludeNames })
    res.json({ names })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Name generation failed.'
    console.error('[EXIST] Name generation error:', message)
    res.status(500).json({ error: message })
  }
})

app.post('/api/users/sync', requireUserId, async (req, res) => {
  if (!isDbConfigured()) {
    dbUnavailable(res)
    return
  }

  const body = req.body as Partial<User>
  const userId = (req as AuthedRequest).userId

  if (body.id !== userId) {
    res.status(403).json({ error: 'User id mismatch.' })
    return
  }

  if (!body.email || !body.name || !body.createdAt) {
    res.status(400).json({ error: 'Invalid user payload.' })
    return
  }

  try {
    await upsertUser({
      id: body.id,
      email: body.email,
      name: body.name,
      createdAt: body.createdAt,
    })
    res.json({ ok: true })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to sync user.'
    console.error('[EXIST] User sync error:', message)
    res.status(500).json({ error: message })
  }
})

app.get('/api/builds', requireUserId, async (req, res) => {
  if (!isDbConfigured()) {
    dbUnavailable(res)
    return
  }

  try {
    const builds = await listBuilds((req as AuthedRequest).userId)
    res.json(builds)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to load builds.'
    res.status(500).json({ error: message })
  }
})

app.post('/api/builds', requireUserId, async (req, res) => {
  if (!isDbConfigured()) {
    dbUnavailable(res)
    return
  }

  const build = req.body as Build
  const userId = (req as AuthedRequest).userId

  if (!build?.id || build.userId !== userId) {
    res.status(400).json({ error: 'Invalid build payload.' })
    return
  }

  try {
    const saved = await insertBuild(build)
    res.status(201).json(saved)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to save build.'
    res.status(500).json({ error: message })
  }
})

app.put('/api/builds/:id', requireUserId, async (req, res) => {
  if (!isDbConfigured()) {
    dbUnavailable(res)
    return
  }

  const build = req.body as Build
  const userId = (req as AuthedRequest).userId

  if (!build?.id || build.id !== req.params.id || build.userId !== userId) {
    res.status(400).json({ error: 'Invalid build payload.' })
    return
  }

  try {
    const saved = await updateBuildRecord(build)
    res.json(saved)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to update build.'
    res.status(500).json({ error: message })
  }
})

app.delete('/api/builds', requireUserId, async (req, res) => {
  if (!isDbConfigured()) {
    dbUnavailable(res)
    return
  }

  try {
    const count = await deleteAllBuilds((req as AuthedRequest).userId)
    res.json({ ok: true, deleted: count })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to delete builds.'
    res.status(500).json({ error: message })
  }
})

app.post('/api/admin/reset-db', async (req, res) => {
  if (!isDbConfigured()) {
    dbUnavailable(res)
    return
  }

  const secret = process.env.ADMIN_SECRET
  if (secret && req.header('x-admin-secret') !== secret) {
    res.status(403).json({ error: 'Forbidden.' })
    return
  }

  try {
    await resetDatabase()
    res.json({ ok: true })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to reset database.'
    res.status(500).json({ error: message })
  }
})

app.listen(PORT, async () => {
  console.log(`EXIST API running on http://localhost:${PORT}`)
  if (!process.env.ANTHROPIC_API_KEY) {
    console.warn('⚠ ANTHROPIC_API_KEY not set — generation will fail until configured.')
  }
  if (!isDbConfigured()) {
    console.warn('⚠ DATABASE_URL not set — using localStorage only on the client.')
  } else {
    const ok = await checkDbConnection()
    console.log(ok ? '✓ Supabase/Postgres connected' : '⚠ Database connection failed — check DATABASE_URL')
  }
})
