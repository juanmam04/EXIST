import type Anthropic from '@anthropic-ai/sdk'
import { ANTHROPIC_MODEL, getAnthropicClient } from './anthropicClient.js'
import type { StudioAgentFile, StudioAgentFileOperation, StudioAgentInput, StudioAgentResult } from './studioAgent.js'

const MAX_EMBED_FILES = 12
const MAX_FILE_CHARS = 12_000

const BATCH_SYSTEM = `You are EXIST Build Studio — a coding agent for React + Vite + TypeScript products.

The user wants a BROAD design / product improvement. You MUST finish in ONE apply_changes call.

Rules:
- Submit 3–8 files max: src/styles.css first, then src/config/appConfig.ts, then key src/pages/*.tsx.
- Write COMPLETE file contents — no "..." placeholders.
- Professional modern UI: spacing, typography, color hierarchy, clear CTAs.
- Add obvious missing MVP pages (login, booking) only if clearly needed — keep them minimal.
- Match user language in UI copy.
- Do NOT explain at length — put effort into the files.`

const APPLY_CHANGES_TOOL: Anthropic.Tool = {
  name: 'apply_changes',
  description: 'Submit all file creates/updates in one batch.',
  input_schema: {
    type: 'object',
    properties: {
      summary: { type: 'string', description: '2-3 sentence summary for the user' },
      files: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            path: { type: 'string' },
            content: { type: 'string' },
          },
          required: ['path', 'content'],
          additionalProperties: false,
        },
      },
    },
    required: ['summary', 'files'],
    additionalProperties: false,
  },
}

function normalizePath(path: string): string {
  return path.replace(/^\/+/, '').replace(/\\/g, '/')
}

function filePriority(path: string): number {
  if (path.includes('styles.css')) return 0
  if (path.includes('appConfig')) return 1
  if (path.includes('/pages/Home')) return 2
  if (path.includes('/pages/')) return 3
  if (path.endsWith('.css')) return 4
  if (path.includes('/components/')) return 5
  if (path.includes('App.tsx')) return 6
  return 7
}

function selectEmbedFiles(files: StudioAgentFile[]): StudioAgentFile[] {
  return [...files]
    .sort((a, b) => filePriority(a.path) - filePriority(b.path))
    .slice(0, MAX_EMBED_FILES)
    .map((f) => ({
      path: f.path,
      content:
        f.content.length > MAX_FILE_CHARS
          ? `${f.content.slice(0, MAX_FILE_CHARS)}\n/* … truncated */`
          : f.content,
    }))
}

function buildBatchPrompt(input: StudioAgentInput, embedded: StudioAgentFile[], allPaths: string[]): string {
  const fileBlocks = embedded.map((f) => `### ${f.path}\n${f.content}`).join('\n\n')
  const pathList = allPaths.sort().join('\n')

  return `Build: ${input.buildName}
Product idea: ${input.originalIdea}
${input.productType ? `Product type: ${input.productType}` : ''}
${input.market ? `Market: ${input.market}` : ''}
Language: ${input.language === 'es' ? 'Spanish UI copy' : 'English UI copy'}

User request: ${input.command}

All project paths (${allPaths.length}):
${pathList}

Key file contents (${embedded.length} shown):
${fileBlocks}

Apply a cohesive design upgrade and add obvious missing MVP screens if needed. Submit via apply_changes.`
}

function buildBatchUserContent(
  input: StudioAgentInput,
  embedded: StudioAgentFile[],
  allPaths: string[],
): Anthropic.ContentBlockParam[] {
  let text = buildBatchPrompt(input, embedded, allPaths)
  if (input.images?.length) {
    text += `\n\nThe user attached ${input.images.length} image(s). Match layout, colors, and UI feel from the reference.`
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

function diffFiles(original: Map<string, string>, current: Map<string, string>): StudioAgentFileOperation[] {
  const ops: StudioAgentFileOperation[] = []

  for (const [path, afterContent] of current) {
    if (!original.has(path)) {
      ops.push({ type: 'create', path, description: `Create ${path}`, afterContent })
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

export async function runStudioAgentBatch(input: StudioAgentInput): Promise<StudioAgentResult> {
  const anthropic = getAnthropicClient()
  const original = new Map<string, string>()
  for (const f of input.files) {
    original.set(normalizePath(f.path), f.content)
  }
  const working = new Map(original)
  const allPaths = [...original.keys()]
  const embedded = selectEmbedFiles(input.files)

  const response = await anthropic.messages.create({
    model: ANTHROPIC_MODEL,
    max_tokens: 16_384,
    system: BATCH_SYSTEM,
    tools: [APPLY_CHANGES_TOOL],
    tool_choice: { type: 'tool', name: 'apply_changes' },
    messages: [{ role: 'user', content: buildBatchUserContent(input, embedded, allPaths) }],
  })

  const toolUse = response.content.find(
    (b): b is Anthropic.ToolUseBlock => b.type === 'tool_use' && b.name === 'apply_changes',
  )

  if (!toolUse) {
    const text = response.content
      .filter((b): b is Anthropic.TextBlock => b.type === 'text')
      .map((b) => b.text)
      .join('\n')
      .trim()
    return {
      outcome: 'clarification',
      message:
        text ||
        (input.language === 'es'
          ? 'No pude aplicar cambios. Probá pedirme una pantalla concreta.'
          : 'Could not apply changes. Try asking for one specific screen.'),
      summary: text || 'Batch agent',
      fileOperations: [],
    }
  }

  const payload = toolUse.input as { summary?: string; files?: { path: string; content: string }[] }
  const summary = typeof payload.summary === 'string' ? payload.summary.trim() : ''
  const files = Array.isArray(payload.files) ? payload.files : []

  for (const file of files.slice(0, 10)) {
    const path = normalizePath(String(file.path ?? ''))
    const content = String(file.content ?? '')
    if (!path || !content) continue
    if (content.length > 120_000) continue
    working.set(path, content)
  }

  const fileOperations = diffFiles(original, working)
  const message =
    summary ||
    (input.language === 'es'
      ? `Actualicé ${fileOperations.length} archivo(s). Revisá la preview.`
      : `Updated ${fileOperations.length} file(s). Check the preview.`)

  if (fileOperations.length > 0) {
    return { outcome: 'proposed', message, summary: message.split('\n')[0] ?? message, fileOperations }
  }

  return {
    outcome: 'info',
    message:
      input.language === 'es'
        ? 'No generé cambios de archivos. Probá ser más específico (ej. "mejorá el Home").'
        : 'No file changes were generated. Try being more specific (e.g. "improve the Home page").',
    summary: message,
    fileOperations: [],
  }
}
