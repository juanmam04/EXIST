import type { StudioPreviewError } from '../../types/studio'
import * as files from '../projectFiles/projectFileService'
import type { FileOperation } from '../buildEngine/types'

export interface PreviewErrorFixResult {
  ops: FileOperation[]
  summary: string
  /** True when a real file fix was proposed */
  fixed: boolean
  reasonIfNotFixed?: string
}

function readOrEmpty(buildId: string, path: string): string {
  return files.readFile(buildId, path)?.content ?? ''
}

function op(
  type: FileOperation['type'],
  path: string,
  description: string,
  afterContent: string,
  beforeContent?: string,
): FileOperation {
  return { type, path, description, afterContent, beforeContent }
}

const ESM_FETCH_RE = /failed to fetch\s+https?:\/\/esm\.sh\/([^\s"'`)]+)/i
const MISSING_MODULE_RE = /could not resolve\s+["']([^"']+)["']/i
const PREVIEW_ENTRY = `import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
`

function fixBareIndexImport(source: string, filePath?: string): string | null {
  let next = source
  const before = next
  if (filePath?.endsWith('App.tsx') && /from\s+['"]index\.tsx['"]/.test(next)) {
    next = next.replace(/from\s+['"]index\.tsx['"]/g, "from './pages/Home'")
  }
  next = next.replace(/from\s+['"]index\.tsx['"]/g, "from './App'")
  next = next.replace(/from\s+['"]index['"]/g, "from './App'")
  next = next.replace(/from\s+['"]\.\/index\.tsx['"]/g, "from './App'")
  next = next.replace(/from\s+['"]https:\/\/esm\.sh\/[^'"]+['"]/g, "from './App'")
  return next !== before ? next : null
}

function fixAppImports(buildId: string): FileOperation[] {
  const ops: FileOperation[] = []
  const appPath = 'src/App.tsx'
  const beforeApp = readOrEmpty(buildId, appPath)
  if (beforeApp) {
    const afterApp = fixBareIndexImport(beforeApp, appPath)
    if (afterApp) {
      ops.push(op('update', appPath, 'Fixed App entry imports for preview bundle', afterApp, beforeApp))
    }
  }

  for (const f of files.listFiles(buildId)) {
    if (!f.path.endsWith('.tsx') && !f.path.endsWith('.ts')) continue
    if (f.path === appPath) continue
    const fixed = fixBareIndexImport(f.content, f.path)
    if (fixed) {
      ops.push(op('update', f.path, 'Fixed module import path for preview', fixed, f.content))
    }
  }

  return ops
}

function ensureMainEntry(buildId: string): FileOperation | null {
  const mainPath = 'src/main.tsx'
  const before = readOrEmpty(buildId, mainPath)
  if (!before) {
    return op('create', mainPath, 'Added main entry for preview', PREVIEW_ENTRY)
  }
  const fixed = fixBareIndexImport(before, mainPath)
  if (fixed) {
    return op('update', mainPath, 'Fixed main entry imports', fixed, before)
  }
  return null
}

/**
 * Build file operations to fix the current preview runtime error when possible.
 */
export function buildPreviewErrorFix(
  buildId: string,
  previewError?: StudioPreviewError | null,
  language: 'es' | 'en' = 'es',
): PreviewErrorFixResult {
  const message = previewError?.message ?? ''
  const failingUrl = previewError?.failingUrl ?? ''
  const combined = `${message} ${failingUrl} ${previewError?.stack ?? ''}`

  const ops: FileOperation[] = []

  const esmMatch = combined.match(ESM_FETCH_RE)
  const resolveMatch = combined.match(MISSING_MODULE_RE)

  if (esmMatch || /esm\.sh\/index\.tsx/i.test(combined) || /index\.tsx/i.test(combined)) {
    ops.push(...fixAppImports(buildId))
    const mainOp = ensureMainEntry(buildId)
    if (mainOp) ops.push(mainOp)

    if (ops.length > 0) {
      return {
        ops,
        fixed: true,
        summary:
          language === 'es'
            ? 'Corregí imports del entry y rutas locales para que el preview no intente cargar index.tsx desde esm.sh.'
            : 'Fixed entry imports and local paths so preview no longer tries to load index.tsx from esm.sh.',
      }
    }

    return {
      ops: [],
      fixed: false,
      summary:
        language === 'es'
          ? 'El preview intenta resolver index.tsx vía esm.sh pero no encontré imports corregibles en el proyecto.'
          : 'Preview tries to resolve index.tsx via esm.sh but no fixable imports were found in the project.',
      reasonIfNotFixed:
        language === 'es'
          ? 'Revisá que App.tsx importe páginas con rutas relativas (./pages/Home).'
          : 'Check that App.tsx imports pages with relative paths (./pages/Home).',
    }
  }

  if (resolveMatch) {
    const missing = resolveMatch[1]
    ops.push(...fixAppImports(buildId))
    if (ops.length > 0) {
      return {
        ops,
        fixed: true,
        summary:
          language === 'es'
            ? `Corregí imports rotos relacionados con "${missing}".`
            : `Fixed broken imports related to "${missing}".`,
      }
    }
  }

  if (previewError?.failingFile) {
    const path = previewError.failingFile.startsWith('src/')
      ? previewError.failingFile
      : `src/${previewError.failingFile}`
    const before = readOrEmpty(buildId, path)
    if (before) {
      const fixed = fixBareIndexImport(before, path)
      if (fixed) {
        ops.push(op('update', path, 'Fixed import in failing file', fixed, before))
        return {
          ops,
          fixed: true,
          summary:
            language === 'es'
              ? `Corregí imports en ${path}.`
              : `Fixed imports in ${path}.`,
        }
      }
    }
  }

  return {
    ops: [],
    fixed: false,
    summary:
      language === 'es'
        ? previewError?.message
          ? `No pude corregir automáticamente: ${previewError.message}`
          : 'No hay error de preview activo para corregir.'
        : previewError?.message
          ? `Could not auto-fix: ${previewError.message}`
          : 'No active preview error to fix.',
    reasonIfNotFixed:
      language === 'es'
        ? 'Describí qué pantalla falla o pegá el mensaje de error completo.'
        : 'Describe which screen fails or paste the full error message.',
  }
}
