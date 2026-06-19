import type Anthropic from '@anthropic-ai/sdk'
import { ANTHROPIC_MODEL, getAnthropicClient } from './anthropicClient.js'
import { runStudioAgentBatch } from './studioAgentBatch.js'
import { isLargeScopeRequest } from './studioAgentScope.js'
import { STUDIO_AGENT_SYSTEM } from './studioAgentPrompt.js'

const MAX_ITERATIONS = 4
const AGENT_WALL_MS = 52_000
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

export interface StudioAgentInput {
  command: string
  language: 'es' | 'en'
  buildName: string
  originalIdea: string
  productType?: string
  market?: string
  files: StudioAgentFile[]
  recentMessages?: { role: 'user' | 'assistant'; content: string }[]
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

Use tools to inspect and edit files. Prefer batching: read what you need, then write. When done, summarize briefly.`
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
  const anthropic = getAnthropicClient()
  const original = new Map<string, string>()
  for (const f of input.files) {
    original.set(normalizePath(f.path), f.content)
  }
  const working = new Map(original)

  const messages: Anthropic.MessageParam[] = [
    { role: 'user', content: buildInitialUserMessage(input, original.size, [...original.keys()].sort()) },
  ]

  let lastAssistantText = ''
  let iterations = 0
  const deadline = Date.now() + AGENT_WALL_MS

  while (iterations < MAX_ITERATIONS && Date.now() < deadline) {
    iterations += 1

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
      break
    }

    const toolResults: Anthropic.ToolResultBlockParam[] = toolUses.map((tool) => ({
      type: 'tool_result',
      tool_use_id: tool.id,
      content: runTool(tool.name, tool.input as Record<string, unknown>, working),
    }))

    messages.push({ role: 'user', content: toolResults })
  }

  const fileOperations = diffFiles(original, working)
  const message =
    lastAssistantText ||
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
