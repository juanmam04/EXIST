import type Anthropic from '@anthropic-ai/sdk'

export const MAX_READ_CHARS = 14_000
export const MAX_FILE_BYTES = 120_000

export type FileMap = Map<string, string>

export function normalizeAgentPath(path: string): string {
  return path.replace(/^\/+/, '').replace(/\\/g, '/')
}

export const STUDIO_AGENT_TOOLS: Anthropic.Tool[] = [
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
    name: 'patch_file',
    description: 'Apply a search/replace edit to a file. search must match exactly once.',
    input_schema: {
      type: 'object',
      properties: {
        path: { type: 'string' },
        search: { type: 'string', description: 'Exact substring to find' },
        replace: { type: 'string', description: 'Replacement text' },
      },
      required: ['path', 'search', 'replace'],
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

export function runStudioAgentTool(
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
      const path = normalizeAgentPath(String(input.path ?? ''))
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
      const path = normalizeAgentPath(String(input.path ?? ''))
      const content = String(input.content ?? '')
      if (!path) return 'Error: path required'
      if (content.length > MAX_FILE_BYTES) return 'Error: file too large'
      files.set(path, content)
      return `OK: wrote ${path} (${content.length} chars)`
    }
    case 'patch_file': {
      const path = normalizeAgentPath(String(input.path ?? ''))
      const search = String(input.search ?? '')
      const replace = String(input.replace ?? '')
      if (!path) return 'Error: path required'
      if (!search) return 'Error: search required'
      const content = files.get(path)
      if (content === undefined) return `Error: file not found: ${path}`
      const count = content.split(search).length - 1
      if (count === 0) return `Error: search string not found in ${path}`
      if (count > 1) return `Error: search string found ${count} times — use a more specific search`
      files.set(path, content.replace(search, replace))
      return `OK: patched ${path}`
    }
    case 'delete_file': {
      const path = normalizeAgentPath(String(input.path ?? ''))
      if (!files.has(path)) return `Error: file not found: ${path}`
      files.delete(path)
      return `OK: deleted ${path}`
    }
    default:
      return `Error: unknown tool ${name}`
  }
}

export function toolStepLabel(
  name: string,
  input: Record<string, unknown>,
  lang: 'es' | 'en',
): string {
  switch (name) {
    case 'read_file':
      return lang === 'es' ? `Leyendo ${String(input.path ?? 'archivo')}` : `Reading ${String(input.path ?? 'file')}`
    case 'write_file':
      return lang === 'es' ? `Escribiendo ${String(input.path ?? 'archivo')}` : `Writing ${String(input.path ?? 'file')}`
    case 'patch_file':
      return lang === 'es' ? `Editando ${String(input.path ?? 'archivo')}` : `Patching ${String(input.path ?? 'file')}`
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
