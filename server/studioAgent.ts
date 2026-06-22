import type Anthropic from '@anthropic-ai/sdk'
import { ANTHROPIC_MODEL, getAnthropicClient } from './anthropicClient.js'
import { runStudioAgentBatch } from './studioAgentBatch.js'
import { isLargeScopeRequest } from './studioAgentScope.js'
import { STUDIO_AGENT_SYSTEM } from './studioAgentPrompt.js'
import type { StudioAgentImage } from './studioAgentImages.js'

const MAX_ITERATIONS = 4
const AGENT_WALL_MS = 52_000
export const JOB_TICK_WALL_MS = 45_000
export const JOB_TICK_MAX_ITERATIONS = 3
export const JOB_MAX_TOTAL_ITERATIONS = 12
const MAX_READ_CHARS = 14000
const MAX_FILE_BYTES = 120_000

export interface StudioAgentFile {
  path: string
  content: string
}

export interface StudioAgentFileOperation {
  type: 'create' | 'update' | 'delete'
  path: string
  description: string
  beforeContent?: string
  afterContent: string
}

export interface StudioAgentPreviewError {
  message: string
  source?: string
  file?: string
}

export interface StudioAgentInput {
  command: string
  language: 'es' | 'en'
  buildName: string
  originalIdea: string
  productType?: string
  market?: string
  files: StudioAgentFile[]
  recentMessages?: { role: 'user' | 'assistant'; content: string }[]
  previewError?: StudioAgentPreviewError
  images?: StudioAgentImage[]
}

export interface StudioAgentJobStep {
  id: string
  type: 'thinking' | 'tool'
  label: string
  toolName?: string
  at: string
}

export interface SerializableAgentState {
  original: Record<string, string>
  working: Record<string, string>
  messages: Anthropic.MessageParam[]
  iterations: number
  lastAssistantText: string
  initialized: boolean
}

export interface StudioAgentResult {
  outcome: 'proposed' | 'clarification' | 'info'
  message: string
  summary: string
  fileOperations: StudioAgentFileOperation[]
}

const TOOLS: Anthropic.Tool[] = [
  {
    name: 'list_files',
    description: 'List all file paths in the project, sorted alphabetically.',
    input_schema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'read_file',
    description: 'Read the full content of a file by path.',
    input_schema: {
      type: 'object',
      properties: { path: { type: 'string', description: 'Relative path e.g. src/pages/Home.tsx' } },
      required: ['path'],
      additionalProperties: false,
    },
  },
  {
    name: 'search_files',
    description: 'Search project files by query string in path or content (case-insensitive).',
    input_schema: {
      type: 'object',
      properties: { query: { type: 'string' } },
      required: ['query'],
      additionalProperties: false,
    },
  },
  {
    name: 'write_file',
    description: 'Create or overwrite a file with the full new content.',
    input_schema: {
      type: 'object',
      properties: {
        path: { type: 'string' },
        content: { type: 'string', description: 'Complete file content' },
      },
      required: ['path', 'content'],
      additionalProperties: false,
    },
  },
  {
    name: 'delete_file',
    description: 'Delete a file from the project.',
    input_schema: {
      type: 'object',
      properties: { path: { type: 'string' } },
      required: ['path'],
      additionalProperties: false,
    },
  },
]

type FileMap = Map<string, string>

function normalizePath(path: string): string {
  return path.replace(/^\/+/, '').replace(/\\/g, '/')
}

function buildInitialUserMessage(input: StudioAgentInput, fileCount: number, paths: string[]): string {
  const history =
    input.recentMessages?.length ?
      `\n\nRecent conversation:\n${input.recentMessages
        .slice(-6)
        .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content.slice(0, 400)}`)
        .join('\n')}`
    : ''

  const pathPreview = paths.slice(0, 40).join('\n')
  const pathMore = paths.length > 40 ? `\n… and ${paths.length - 40} more` : ''

  return `Build: ${input.buildName}
Product idea: ${input.originalIdea}
${input.productType ? `Product type: ${input.productType}` : ''}
${input.market ? `Market: ${input.market}` : ''}
Language: ${input.language === 'es' ? 'Spanish' : 'English'}
Project files: ${fileCount}

File paths:
${pathPreview}${pathMore}

User request: ${input.command}${history}
${
  input.previewError ?
    `\n\nPreview error (fix if the user asks):\n${input.previewError.message}${
      input.previewError.file ? `\nFile: ${input.previewError.file}` : ''
    }${input.previewError.source ? `\nSource: ${input.previewError.source}` : ''}`
  : ''
}

Use tools to inspect and edit files. Prefer batching: read what you need, then write. When done, summarize briefly.`
}

function buildInitialUserContent(
  input: StudioAgentInput,
  fileCount: number,
  paths: string[],
): Anthropic.ContentBlockParam[] {
  let text = buildInitialUserMessage(input, fileCount, paths)
  if (input.images?.length) {
    text += `\n\nThe user attached ${input.images.length} image(s). Treat them as visual reference for layout, colors, typography, spacing, and UI structure.`
  }
  const blocks: Anthropic.ContentBlockParam[] = [{ type: 'text', text }]
  for (const img of input.images ?? []) {
    blocks.push({
      type: 'image',
      source: { type: 'base64', media_type: img.mediaType, data: img.data },
    })
  }
  return blocks
}

function runTool(
  name: string,
  input: Record<string, unknown>,
  files: FileMap,
): string {
  switch (name) {
    case 'list_files': {
      const paths = [...files.keys()].sort()
      return paths.length ? paths.join('\n') : '(no files)'
    }
    case 'read_file': {
      const path = normalizePath(String(input.path ?? ''))
      const content = files.get(path)
      if (content === undefined) return `Error: file not found: ${path}`
      if (content.length > MAX_READ_CHARS) {
        return `${content.slice(0, MAX_READ_CHARS)}\n\n… [truncated ${content.length - MAX_READ_CHARS} chars]`
      }
      return content
    }
    case 'search_files': {
      const q = String(input.query ?? '').toLowerCase()
      if (!q) return 'Error: query required'
      const hits = [...files.entries()]
        .filter(([p, c]) => p.toLowerCase().includes(q) || c.toLowerCase().includes(q))
        .slice(0, 20)
        .map(([p]) => p)
      return hits.length ? hits.join('\n') : '(no matches)'
    }
    case 'write_file': {
      const path = normalizePath(String(input.path ?? ''))
      const content = String(input.content ?? '')
      if (!path) return 'Error: path required'
      if (content.length > MAX_FILE_BYTES) return 'Error: file too large'
      files.set(path, content)
      return `OK: wrote ${path} (${content.length} chars)`
    }
    case 'delete_file': {
      const path = normalizePath(String(input.path ?? ''))
      if (!files.has(path)) return `Error: file not found: ${path}`
      files.delete(path)
      return `OK: deleted ${path}`
    }
    default:
      return `Error: unknown tool ${name}`
  }
}

function diffFiles(original: FileMap, current: FileMap): StudioAgentFileOperation[] {
  const ops: StudioAgentFileOperation[] = []

  for (const [path, afterContent] of current) {
    if (!original.has(path)) {
      ops.push({
        type: 'create',
        path,
        description: `Create ${path}`,
        afterContent,
      })
    } else if (original.get(path) !== afterContent) {
      ops.push({
        type: 'update',
        path,
        description: `Update ${path}`,
        beforeContent: original.get(path),
        afterContent,
      })
    }
  }

  for (const path of original.keys()) {
    if (!current.has(path)) {
      ops.push({
        type: 'delete',
        path,
        description: `Delete ${path}`,
        beforeContent: original.get(path),
        afterContent: '',
      })
    }
  }

  return ops
}

function extractAssistantText(content: Anthropic.ContentBlock[]): string {
  return content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('\n')
    .trim()
}

function fileMapFromInput(input: StudioAgentInput): FileMap {
  const original = new Map<string, string>()
  for (const f of input.files) {
    original.set(normalizePath(f.path), f.content)
  }
  return original
}

export function createAgentRunState(input: StudioAgentInput): SerializableAgentState {
  const original = fileMapFromInput(input)
  const working = new Map(original)
  return {
    original: Object.fromEntries(original),
    working: Object.fromEntries(working),
    messages: [
      {
        role: 'user',
        content: buildInitialUserContent(input, original.size, [...original.keys()].sort()),
      },
    ],
    iterations: 0,
    lastAssistantText: '',
    initialized: true,
  }
}

function toFileMap(record: Record<string, string>): FileMap {
  return new Map(Object.entries(record))
}

function toolStepLabel(name: string, input: Record<string, unknown>, lang: 'es' | 'en'): string {
  switch (name) {
    case 'read_file':
      return lang === 'es' ? `Leyendo ${String(input.path ?? 'archivo')}` : `Reading ${String(input.path ?? 'file')}`
    case 'write_file':
      return lang === 'es' ? `Escribiendo ${String(input.path ?? 'archivo')}` : `Writing ${String(input.path ?? 'file')}`
    case 'delete_file':
      return lang === 'es' ? `Eliminando ${String(input.path ?? 'archivo')}` : `Deleting ${String(input.path ?? 'file')}`
    case 'search_files':
      return lang === 'es' ? `Buscando "${String(input.query ?? '')}"` : `Searching "${String(input.query ?? '')}"`
    case 'list_files':
      return lang === 'es' ? 'Listando archivos' : 'Listing files'
    default:
      return name
  }
}

function newStep(type: StudioAgentJobStep['type'], label: string, toolName?: string): StudioAgentJobStep {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    type,
    label,
    toolName,
    at: new Date().toISOString(),
  }
}

export async function advanceAgentRun(
  input: StudioAgentInput,
  state: SerializableAgentState,
  opts: { maxIterations: number; wallMs: number; maxTotalIterations?: number },
): Promise<{ state: SerializableAgentState; steps: StudioAgentJobStep[]; done: boolean }> {
  const anthropic = getAnthropicClient()
  const original = toFileMap(state.original)
  const working = toFileMap(state.working)
  const messages = [...state.messages]
  let lastAssistantText = state.lastAssistantText
  let iterations = state.iterations
  const steps: StudioAgentJobStep[] = []
  const deadline = Date.now() + opts.wallMs
  const maxTotal = opts.maxTotalIterations ?? JOB_MAX_TOTAL_ITERATIONS
  let done = false

  while (iterations < opts.maxIterations && iterations < maxTotal && Date.now() < deadline) {
    iterations += 1
    steps.push(
      newStep(
        'thinking',
        input.language === 'es' ? 'Analizando tu proyecto…' : 'Analyzing your project…',
      ),
    )

    const response = await anthropic.messages.create({
      model: ANTHROPIC_MODEL,
      max_tokens: 8192,
      system: STUDIO_AGENT_SYSTEM,
      tools: TOOLS,
      messages,
    })

    lastAssistantText = extractAssistantText(response.content)
    messages.push({ role: 'assistant', content: response.content })

    const toolUses = response.content.filter(
      (b): b is Anthropic.ToolUseBlock => b.type === 'tool_use',
    )

    if (response.stop_reason === 'end_turn' || toolUses.length === 0) {
      done = true
      break
    }

    for (const tool of toolUses) {
      steps.push(
        newStep(
          'tool',
          toolStepLabel(tool.name, tool.input as Record<string, unknown>, input.language),
          tool.name,
        ),
      )
    }

    const toolResults: Anthropic.ToolResultBlockParam[] = toolUses.map((tool) => ({
      type: 'tool_result',
      tool_use_id: tool.id,
      content: runTool(tool.name, tool.input as Record<string, unknown>, working),
    }))

    messages.push({ role: 'user', content: toolResults })

    if (iterations >= maxTotal) {
      done = true
      break
    }
  }

  return {
    state: {
      original: state.original,
      working: Object.fromEntries(working),
      messages,
      iterations,
      lastAssistantText,
      initialized: true,
    },
    steps,
    done: done || iterations >= maxTotal,
  }
}

export function buildAgentResult(input: StudioAgentInput, state: SerializableAgentState): StudioAgentResult {
  const original = toFileMap(state.original)
  const working = toFileMap(state.working)
  const fileOperations = diffFiles(original, working)
  const message =
    state.lastAssistantText ||
    (input.language === 'es' ?
      'Listo. Revisá los cambios en la preview.'
    : 'Done. Review the changes in the preview.')

  if (fileOperations.length > 0) {
    return {
      outcome: 'proposed',
      message,
      summary: message.split('\n')[0] ?? message,
      fileOperations,
    }
  }

  const looksLikeQuestion = /\?[\s]*$|\?$/.test(message.trim())
  return {
    outcome: looksLikeQuestion ? 'clarification' : 'info',
    message,
    summary: message,
    fileOperations: [],
  }
}

export async function runStudioAgent(input: StudioAgentInput): Promise<StudioAgentResult> {
  if (isLargeScopeRequest(input.command)) {
    try {
      const batch = await runStudioAgentBatch(input)
      if (batch.fileOperations.length > 0) return batch
    } catch (error) {
      console.warn('[EXIST] Batch agent failed, falling back to iterative:', error)
    }
  }
  return runStudioAgentIterative(input)
}

async function runStudioAgentIterative(input: StudioAgentInput): Promise<StudioAgentResult> {
  let state = createAgentRunState(input)
  const advanced = await advanceAgentRun(input, state, {
    maxIterations: MAX_ITERATIONS,
    wallMs: AGENT_WALL_MS,
    maxTotalIterations: MAX_ITERATIONS,
  })
  state = advanced.state
  return buildAgentResult(input, state)
}
