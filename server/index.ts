import dotenv from 'dotenv'
import express from 'express'
import cors from 'cors'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
dotenv.config({ path: path.join(root, '.env') })
dotenv.config({ path: path.join(root, '.env.local'), override: true })
import { generateWithAI } from './generate.js'
import { thinkWithAI } from './think.js'
import { refineIdeaFromHistory } from './refineIdea.js'
import { generateNameOptions } from './generateName.js'
import { transcribeWithWhisper } from './transcribe.js'
import { parseThinkApiHistory } from '../src/lib/thinkHistory.js'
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
import {
  getUserFromBearer,
  isBootstrapEmail,
  isSupabaseAuthConfigured,
} from './supabaseAuth.js'
import {
  countAdmins,
  getProfileById,
  listAllProfiles,
  promoteProfileToAdmin,
  setProfileRole,
} from './adminRepository.js'
import type { Build } from '../src/types/build.js'
import type { User } from '../src/types/user.js'
import { registerGitHubRoutes } from './githubRoutes.js'
import { registerPreviewRoutes } from './previewRoutes.js'
import { registerStudioFilesRoutes } from './studioFilesRoutes.js'
import { registerDeployRoutes } from './deployRoutes.js'
import { isGitHubConfigured } from './github/config.js'
import { isVercelDeployConfigured } from './vercelDeploy.js'
import { runStudioAgent } from './studioAgent.js'
import {
  createStudioAgentJob,
  getStudioAgentJob,
  studioAgentJobPublicView,
  tickStudioAgentJob,
} from './studioAgentJobs.js'
import { casualStudioReply, isCasualStudioCommand } from './studioChatGuard.js'
import { runStudioChat } from './studioChatApi.js'
import { resolveAgentFiles } from './studioAgentResolve.js'

const app = express()
const PORT = Number(process.env.PORT) || 3001
const MODEL = process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-4-6'
const distPath = path.join(__dirname, '../dist')

const clientOrigins = process.env.CLIENT_URL?.split(',').map((o) => o.trim()).filter(Boolean) ?? []

if (process.env.NODE_ENV !== 'production') {
  for (const origin of [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:3001',
    'http://127.0.0.1:3001',
  ]) {
    if (!clientOrigins.includes(origin)) clientOrigins.push(origin)
  }
}

app.use(
  cors(
    clientOrigins.length
      ? {
          origin: clientOrigins,
          credentials: true,
        }
      : undefined,
  ),
)
app.use(express.json({ limit: '16mb' }))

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
    github: isGitHubConfigured(),
    preview: true,
    studioAgent: Boolean(process.env.ANTHROPIC_API_KEY),
    cloudFiles: isDbConfigured(),
    deploy: isVercelDeployConfigured(),
  })
})

app.post('/api/generate', async (req, res) => {
  const idea = typeof req.body?.idea === 'string' ? req.body.idea.trim() : ''
  const context = req.body?.context

  if (!idea) {
    res.status(400).json({ error: 'Idea is required.' })
    return
  }

  if (idea.length > 2000) {
    res.status(400).json({ error: 'Idea is too long. Keep it under 2000 characters.' })
    return
  }

  try {
    const system = await generateWithAI(
      idea,
      context && typeof context === 'object' ? context : undefined,
    )
    res.json(system)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Generation failed.'
    console.error('[EXIST] Generation error:', message)
    res.status(500).json({ error: message })
  }
})

app.post('/api/think', async (req, res) => {
  const input = typeof req.body?.input === 'string' ? req.body.input.trim() : ''
  const language = req.body?.language === 'es' ? 'es' : 'en'
  const locale = typeof req.body?.locale === 'string' ? req.body.locale : language === 'es' ? 'es' : 'en'
  const history = parseThinkApiHistory(req.body?.history)
  const ideaDraft = req.body?.ideaDraft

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
    res.json(response)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Think failed.'
    console.error('[EXIST] Think error:', message)
    res.status(500).json({ error: message })
  }
})

app.post('/api/refine-idea', async (req, res) => {
  const history = parseThinkApiHistory(req.body?.history)
  const rawText = typeof req.body?.rawText === 'string' ? req.body.rawText : ''

  if (!history.length && !rawText.trim()) {
    res.status(400).json({ error: 'Conversation history is required.' })
    return
  }

  try {
    const refined = await refineIdeaFromHistory(history, rawText)
    res.json(refined)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Refine idea failed.'
    console.error('[EXIST] Refine idea error:', message)
    res.status(500).json({ error: message })
  }
})

app.post('/api/studio/agent', async (req, res) => {
  const command = typeof req.body?.command === 'string' ? req.body.command.trim() : ''
  const language = req.body?.language === 'es' ? 'es' : 'en'
  const buildId = typeof req.body?.buildId === 'string' ? req.body.buildId.trim() : ''
  const userIdHeader = req.headers['x-user-id']
  const userId = (Array.isArray(userIdHeader) ? userIdHeader[0] : userIdHeader)?.trim() ?? ''

  if (!command) {
    res.status(400).json({ error: 'command is required.' })
    return
  }

  if (command.length > 4000) {
    res.status(400).json({ error: 'Command is too long. Keep it under 4000 characters.' })
    return
  }

  if (isCasualStudioCommand(command)) {
    res.json(casualStudioReply(language))
    return
  }

  const inlineFiles = (Array.isArray(req.body?.files) ? req.body.files : [])
    .filter((f: unknown) => f && typeof f === 'object' && typeof (f as { path?: string }).path === 'string')
    .map((f: { path: string; content: string }) => ({
      path: f.path.trim(),
      content: typeof f.content === 'string' ? f.content : '',
    }))

  const files = await resolveAgentFiles(buildId, userId, inlineFiles)

  if (!files.length) {
    res.status(400).json({
      error: 'No project files found. Open the build again or sync files to the cloud.',
    })
    return
  }

  const recentMessages = Array.isArray(req.body?.recentMessages)
    ? req.body.recentMessages
        .filter(
          (m: unknown) =>
            m &&
            typeof m === 'object' &&
            ((m as { role?: string }).role === 'user' || (m as { role?: string }).role === 'assistant') &&
            typeof (m as { content?: string }).content === 'string',
        )
        .map((m: { role: 'user' | 'assistant'; content: string }) => ({
          role: m.role,
          content: m.content.slice(0, 2000),
        }))
    : []

  try {
    const result = await runStudioAgent({
      command,
      language,
      buildName: typeof req.body?.buildName === 'string' ? req.body.buildName : 'Build',
      originalIdea: typeof req.body?.originalIdea === 'string' ? req.body.originalIdea : '',
      productType: typeof req.body?.productType === 'string' ? req.body.productType : undefined,
      market: typeof req.body?.market === 'string' ? req.body.market : undefined,
      files,
      recentMessages,
    })
    res.json(result)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Studio agent failed.'
    console.error('[EXIST] Studio agent error:', message)
    res.status(500).json({ error: message })
  }
})

app.post('/api/studio/agent/jobs', async (req, res) => {
  const command = typeof req.body?.command === 'string' ? req.body.command.trim() : ''
  const language = req.body?.language === 'es' ? 'es' : 'en'
  const buildId = typeof req.body?.buildId === 'string' ? req.body.buildId.trim() : ''
  const userIdHeader = req.headers['x-user-id']
  const userId = (Array.isArray(userIdHeader) ? userIdHeader[0] : userIdHeader)?.trim() ?? ''

  if (!command) {
    res.status(400).json({ error: 'command is required.' })
    return
  }

  if (command.length > 4000) {
    res.status(400).json({ error: 'Command is too long. Keep it under 4000 characters.' })
    return
  }

  if (isCasualStudioCommand(command)) {
    res.json(casualStudioReply(language))
    return
  }

  const inlineFiles = (Array.isArray(req.body?.files) ? req.body.files : [])
    .filter((f: unknown) => f && typeof f === 'object' && typeof (f as { path?: string }).path === 'string')
    .map((f: { path: string; content: string }) => ({
      path: f.path.trim(),
      content: typeof f.content === 'string' ? f.content : '',
    }))

  const files = await resolveAgentFiles(buildId, userId, inlineFiles)

  if (!files.length) {
    res.status(400).json({
      error: 'No project files found. Open the build again or sync files to the cloud.',
    })
    return
  }

  const previewErrorRaw = req.body?.previewError
  const previewError =
    previewErrorRaw &&
    typeof previewErrorRaw === 'object' &&
    typeof previewErrorRaw.message === 'string' &&
    previewErrorRaw.message.trim() ?
      {
        message: previewErrorRaw.message.trim().slice(0, 2000),
        source: typeof previewErrorRaw.source === 'string' ? previewErrorRaw.source.slice(0, 500) : undefined,
        file: typeof previewErrorRaw.file === 'string' ? previewErrorRaw.file.slice(0, 500) : undefined,
      }
    : undefined

  const recentMessages = Array.isArray(req.body?.recentMessages)
    ? req.body.recentMessages
        .filter(
          (m: unknown) =>
            m &&
            typeof m === 'object' &&
            ((m as { role?: string }).role === 'user' || (m as { role?: string }).role === 'assistant') &&
            typeof (m as { content?: string }).content === 'string',
        )
        .map((m: { role: 'user' | 'assistant'; content: string }) => ({
          role: m.role,
          content: m.content.slice(0, 2000),
        }))
    : []

  try {
    const job = createStudioAgentJob({
      command,
      language,
      buildName: typeof req.body?.buildName === 'string' ? req.body.buildName : 'Build',
      originalIdea: typeof req.body?.originalIdea === 'string' ? req.body.originalIdea : '',
      productType: typeof req.body?.productType === 'string' ? req.body.productType : undefined,
      market: typeof req.body?.market === 'string' ? req.body.market : undefined,
      files,
      recentMessages,
      previewError,
    })
    res.status(202).json(studioAgentJobPublicView(job))
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Studio agent job failed.'
    console.error('[EXIST] Studio agent job error:', message)
    res.status(500).json({ error: message })
  }
})

app.get('/api/studio/agent/jobs/:jobId', async (req, res) => {
  const jobId = typeof req.params.jobId === 'string' ? req.params.jobId.trim() : ''
  if (!jobId) {
    res.status(400).json({ error: 'jobId required' })
    return
  }

  try {
    let job = getStudioAgentJob(jobId)
    if (!job) {
      res.status(404).json({ error: 'Job not found or expired.' })
      return
    }

    if (job.status === 'running') {
      job = (await tickStudioAgentJob(job.id)) ?? job
    }

    res.json(studioAgentJobPublicView(job))
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Studio agent job poll failed.'
    console.error('[EXIST] Studio agent job poll error:', message)
    res.status(500).json({ error: message })
  }
})

app.post('/api/studio/chat', async (req, res) => {
  const command = typeof req.body?.command === 'string' ? req.body.command.trim() : ''
  const language = req.body?.language === 'es' ? 'es' : 'en'

  if (!command) {
    res.status(400).json({ error: 'command is required.' })
    return
  }

  try {
    const result = await runStudioChat({
      command,
      language,
      buildName: typeof req.body?.buildName === 'string' ? req.body.buildName : 'Build',
      originalIdea: typeof req.body?.originalIdea === 'string' ? req.body.originalIdea : '',
      productType: typeof req.body?.productType === 'string' ? req.body.productType : undefined,
      market: typeof req.body?.market === 'string' ? req.body.market : undefined,
    })
    res.json(result)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Studio chat failed.'
    console.error('[EXIST] Studio chat error:', message)
    res.status(500).json({ error: message })
  }
})

app.post('/api/transcribe', async (req, res) => {
  const audio = typeof req.body?.audio === 'string' ? req.body.audio.trim() : ''
  const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType : 'audio/webm'
  const language =
    typeof req.body?.language === 'string' && req.body.language !== 'auto'
      ? req.body.language
      : undefined

  if (!audio) {
    res.status(400).json({ error: 'Audio is required.' })
    return
  }

  try {
    const buffer = Buffer.from(audio, 'base64')
    if (buffer.length > 12 * 1024 * 1024) {
      res.status(400).json({ error: 'Audio too large. Max 12MB.' })
      return
    }
    const text = await transcribeWithWhisper(buffer, mimeType, language)
    res.json({ text })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Transcription failed.'
    console.error('[EXIST] Transcribe error:', message)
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

app.get('/api/admin/users', async (req, res) => {
  if (!isDbConfigured()) {
    dbUnavailable(res)
    return
  }
  if (!isSupabaseAuthConfigured()) {
    res.status(503).json({ error: 'Supabase auth is not configured on the server.' })
    return
  }

  const authUser = await getUserFromBearer(req)
  if (!authUser) {
    res.status(401).json({ error: 'Sign in required.' })
    return
  }

  const callerProfile = await getProfileById(authUser.id)
  if (callerProfile?.role !== 'admin') {
    res.status(403).json({ error: 'Admin access required.' })
    return
  }

  try {
    const profiles = await listAllProfiles()
    res.json({ profiles })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to list users'
    res.status(500).json({ error: message })
  }
})

app.post('/api/admin/promote-me', async (req, res) => {
  if (!isDbConfigured()) {
    dbUnavailable(res)
    return
  }
  if (!isSupabaseAuthConfigured()) {
    res.status(503).json({ error: 'Supabase auth is not configured on the server.' })
    return
  }

  const authUser = await getUserFromBearer(req)
  if (!authUser?.email) {
    res.status(401).json({ error: 'Sign in required.' })
    return
  }

  const email = authUser.email.toLowerCase()
  const secret = process.env.ADMIN_SECRET
  const bodySecret = typeof req.body?.secret === 'string' ? req.body.secret : ''
  const secretOk = Boolean(secret && bodySecret && bodySecret === secret)

  let allowed = secretOk
  if (!allowed && isBootstrapEmail(email)) allowed = true
  if (!allowed) {
    const admins = await countAdmins()
    if (admins === 0) allowed = true
  }

  if (!allowed) {
    res.status(403).json({
      error:
        'Not allowed. Use ADMIN_SECRET, add your email to ADMIN_BOOTSTRAP_EMAILS, or become the first admin.',
    })
    return
  }

  try {
    const fullName =
      (authUser.user_metadata?.full_name as string | undefined) ??
      (authUser.user_metadata?.name as string | undefined)
    const profile = await promoteProfileToAdmin(authUser.id, email, fullName)
    res.json({ ok: true, role: profile.role, email: profile.email })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to promote user.'
    res.status(500).json({ error: message })
  }
})

app.post('/api/admin/set-user-role', async (req, res) => {
  if (!isDbConfigured()) {
    dbUnavailable(res)
    return
  }
  if (!isSupabaseAuthConfigured()) {
    res.status(503).json({ error: 'Supabase auth is not configured on the server.' })
    return
  }

  const authUser = await getUserFromBearer(req)
  if (!authUser) {
    res.status(401).json({ error: 'Sign in required.' })
    return
  }

  const callerProfile = await getProfileById(authUser.id)
  if (callerProfile?.role !== 'admin') {
    res.status(403).json({ error: 'Admin access required.' })
    return
  }

  const userId = typeof req.body?.userId === 'string' ? req.body.userId.trim() : ''
  const role = req.body?.role === 'admin' ? 'admin' : req.body?.role === 'user' ? 'user' : null

  if (!userId || !role) {
    res.status(400).json({ error: 'userId and role (admin|user) are required.' })
    return
  }

  try {
    const updated = await setProfileRole(userId, role)
    res.json({ ok: true, role: updated.role, userId: updated.id })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to update role.'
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

registerGitHubRoutes(app)
registerPreviewRoutes(app)
registerStudioFilesRoutes(app)
registerDeployRoutes(app)

if (fs.existsSync(distPath)) {
  app.use(express.static(distPath, { index: false, maxAge: '1h' }))

  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) {
      next()
      return
    }
    res.sendFile(path.join(distPath, 'index.html'), (err) => {
      if (err) next(err)
    })
  })
}

app.listen(PORT, async () => {
  console.log(`EXIST server running on http://localhost:${PORT}`)
  if (fs.existsSync(distPath)) {
    console.log('✓ Serving frontend from dist/')
  } else {
    console.warn('⚠ dist/ not found — run npm run build for production, or npm run dev for local UI')
  }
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
