import type Anthropic from '@anthropic-ai/sdk'
import { ANTHROPIC_MODEL, getAnthropicClient } from './anthropicClient.js'
import { runStudioAgentBatch } from './studioAgentBatch.js'
import { isLargeScopeRequest } from './studioAgentScope.js'
import { STUDIO_AGENT_SYSTEM } from './studioAgentPrompt.js'
import type { StudioAgentImage } from './studioAgentImages.js'
import {
  MAX_READ_CHARS,
  runStudioAgentTool,
  STUDIO_AGENT_TOOLS,
  toolStepLabel,
  type FileMap,
  normalizeAgentPath,
} from './studioAgentTools.js'

const MAX_ITERATIONS = 8
const AGENT_WALL_MS = 90_000
export const JOB_TICK_WALL_MS = 45_000
export const JOB_TICK_MAX_ITERATIONS = 3
export const JOB_MAX_TOTAL_ITERATIONS = 15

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
  return runStudioAgentTool(name, input, files)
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
    original.set(normalizeAgentPath(f.path), f.content)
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

function toolStepLabelLocal(name: string, input: Record<string, unknown>, lang: 'es' | 'en'): string {
  return toolStepLabel(name, input, lang)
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
      tools: STUDIO_AGENT_TOOLS,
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
          toolStepLabelLocal(tool.name, tool.input as Record<string, unknown>, input.language),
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
