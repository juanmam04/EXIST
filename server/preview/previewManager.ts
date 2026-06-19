import { spawn, type ChildProcess } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const EXIST_ROOT = path.resolve(__dirname, '../..')
const RUNTIME_DIR = path.join(__dirname, 'runtime')
const WORKSPACES_DIR = path.join(__dirname, 'workspaces')
const VITE_CONFIG = path.join(RUNTIME_DIR, 'vite.config.ts')
const PORT_MIN = 5200
const PORT_MAX = 5299

interface PreviewSession {
  buildId: string
  port: number
  process: ChildProcess
  url: string
  ready: boolean
  lastSyncAt: number
  logs: string[]
}

const sessions = new Map<string, PreviewSession>()
const usedPorts = new Set<number>()

function appendPreviewLog(buildId: string, line: string, stream: 'out' | 'err'): void {
  const session = sessions.get(buildId)
  if (!session) return
  const prefix = stream === 'err' ? '[stderr] ' : ''
  for (const part of line.split('\n').filter(Boolean)) {
    session.logs.push(`${prefix}${part}`)
  }
  if (session.logs.length > 600) {
    session.logs.splice(0, session.logs.length - 600)
  }
}

function ensureDir(dir: string): void {
  fs.mkdirSync(dir, { recursive: true })
}

function findFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const tryPort = (port: number) => {
      if (port > PORT_MAX) {
        reject(new Error('No free preview ports'))
        return
      }
      if (usedPorts.has(port)) {
        tryPort(port + 1)
        return
      }
      const server = http.createServer()
      server.once('error', () => tryPort(port + 1))
      server.listen(port, '127.0.0.1', () => {
        server.close(() => resolve(port))
      })
    }
    tryPort(PORT_MIN)
  })
}

async function waitForHttp(url: string, timeoutMs = 30_000): Promise<void> {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      await new Promise<void>((resolve, reject) => {
        const req = http.get(url, (res) => {
          res.resume()
          if (res.statusCode && res.statusCode < 500) resolve()
          else reject(new Error(`status ${res.statusCode}`))
        })
        req.on('error', reject)
        req.setTimeout(2000, () => {
          req.destroy()
          reject(new Error('timeout'))
        })
      })
      return
    } catch {
      await new Promise((r) => setTimeout(r, 400))
    }
  }
  throw new Error(`Preview server did not start: ${url}`)
}

function writeWorkspace(buildId: string, files: { path: string; content: string }[]): string {
  const wsDir = path.join(WORKSPACES_DIR, buildId)
  ensureDir(wsDir)

  for (const file of files) {
    const full = path.join(wsDir, file.path.replace(/^\//, ''))
    ensureDir(path.dirname(full))
    fs.writeFileSync(full, file.content, 'utf8')
  }

  return wsDir
}

function spawnVite(buildId: string, wsDir: string, port: number): ChildProcess {
  const env = {
    ...process.env,
    EXIST_PREVIEW_ROOT: wsDir,
    EXIST_PREVIEW_PORT: String(port),
  }

  const isWin = process.platform === 'win32'
  const viteBin = path.join(EXIST_ROOT, 'node_modules', 'vite', 'bin', 'vite.js')
  const proc = spawn(process.execPath, [viteBin, '--config', VITE_CONFIG], {
    cwd: EXIST_ROOT,
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: false,
  })

  proc.stdout?.on('data', (chunk: Buffer) => {
    const line = chunk.toString().trim()
    if (line) {
      console.log(`[preview:${buildId}] ${line}`)
      appendPreviewLog(buildId, line, 'out')
    }
  })
  proc.stderr?.on('data', (chunk: Buffer) => {
    const line = chunk.toString().trim()
    if (line) {
      if (!line.includes('[vite]')) console.warn(`[preview:${buildId}] ${line}`)
      appendPreviewLog(buildId, line, 'err')
    }
  })

  proc.on('exit', (code) => {
    usedPorts.delete(port)
    const session = sessions.get(buildId)
    if (session?.process === proc) {
      sessions.delete(buildId)
    }
    if (code !== 0 && code !== null) {
      console.warn(`[preview:${buildId}] exited with code ${code}`)
    }
  })

  return proc
}

export interface SyncPreviewInput {
  buildId: string
  files: { path: string; content: string }[]
}

export interface SyncPreviewResult {
  ok: boolean
  url: string
  port: number
  ready: boolean
  restarted: boolean
  error?: string
}

export async function syncPreview(input: SyncPreviewInput): Promise<SyncPreviewResult> {
  const { buildId, files } = input
  if (!files.length) {
    return { ok: false, url: '', port: 0, ready: false, restarted: false, error: 'No files to sync' }
  }

  try {
    const wsDir = writeWorkspace(buildId, files)
    let session = sessions.get(buildId)
    let restarted = false

    if (!session || session.process.killed || session.process.exitCode !== null) {
      const port = await findFreePort()
      usedPorts.add(port)
      const proc = spawnVite(buildId, wsDir, port)
      const url = `http://127.0.0.1:${port}`
      session = { buildId, port, process: proc, url, ready: false, lastSyncAt: Date.now(), logs: [] }
      sessions.set(buildId, session)
      restarted = true
      appendPreviewLog(buildId, `Starting Vite preview on port ${port}…`, 'out')
      await waitForHttp(url)
      session.ready = true
    } else {
      session.lastSyncAt = Date.now()
    }

    return {
      ok: true,
      url: session.url,
      port: session.port,
      ready: session.ready,
      restarted,
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Preview sync failed'
    return { ok: false, url: '', port: 0, ready: false, restarted: false, error: message }
  }
}

export function getPreviewStatus(buildId: string): { url: string; port: number; ready: boolean } | null {
  const session = sessions.get(buildId)
  if (!session) return null
  return { url: session.url, port: session.port, ready: session.ready }
}

export function getPreviewLogs(buildId: string): string[] {
  return sessions.get(buildId)?.logs ?? []
}

export function stopPreview(buildId: string): void {
  const session = sessions.get(buildId)
  if (!session) return
  usedPorts.delete(session.port)
  session.process.kill('SIGTERM')
  sessions.delete(buildId)
}

process.on('SIGINT', () => {
  for (const [buildId] of sessions) stopPreview(buildId)
})
