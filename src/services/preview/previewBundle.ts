import type { BuildContext } from '../buildStudio/types'
import { previewRouteToPath } from '../projectFiles/appTsxGenerator'
import { preparePreviewFiles } from './previewScaffold'

export type PreviewBundleFiles = Record<string, string>

const SKIP_PATHS = new Set(['vite.config.ts', 'tsconfig.json', 'package.json', 'src/main.tsx'])

const INDEX_TSX = `import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
`

function patchAppForPreview(appSource: string, activeRoute: string): string {
  const entry = previewRouteToPath(activeRoute)
  let next = appSource
  if (next.includes('BrowserRouter')) {
    next = next.replace(
      /import \{([^}]*)\} from ['"]react-router-dom['"]/,
      (_, imports: string) => {
        const parts = imports.split(',').map((s) => s.trim())
        if (!parts.includes('MemoryRouter')) {
          parts.push('MemoryRouter')
        }
        return `import { ${parts.join(', ')} } from 'react-router-dom'`
      },
    )
    next = next.replace(
      '<BrowserRouter>',
      `<MemoryRouter initialEntries={[${JSON.stringify(entry)}]} initialIndex={0}>`,
    )
    next = next.replace('</BrowserRouter>', '</MemoryRouter>')
  }
  return next
}

/** Map Vite project paths to flat preview bundle paths (App.tsx, pages/*, …). */
export function toPreviewBundlePath(projectPath: string): string | null {
  if (SKIP_PATHS.has(projectPath)) return null
  if (projectPath === 'index.html') return null
  if (projectPath === 'src/App.tsx') return '/App.tsx'
  if (projectPath === 'src/styles.css') return '/styles.css'
  if (projectPath.startsWith('src/')) return `/${projectPath.slice(4)}`
  return null
}

export function previewFilesToRecord(files: PreviewBundleFiles): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [filePath, content] of Object.entries(files)) {
    out[filePath.startsWith('/') ? filePath.slice(1) : filePath] = content
  }
  return out
}

function hasPreviewableProject(raw: { path: string }[]): boolean {
  const hasApp = raw.some((f) => f.path === 'src/App.tsx')
  const hasPage = raw.some((f) => f.path.startsWith('src/pages/') && f.path.endsWith('.tsx'))
  return hasApp && hasPage
}

/** Build flat file map for server-side preview bundling (no localStorage writes). */
export function buildPreviewBundle(
  buildId: string,
  ctx: BuildContext,
  activeRoute: string,
): PreviewBundleFiles | null {
  const raw = preparePreviewFiles(buildId, ctx, { persist: false })
  if (!hasPreviewableProject(raw)) return null

  const files: PreviewBundleFiles = {}

  for (const file of raw) {
    const target = toPreviewBundlePath(file.path)
    if (!target) continue

    let content = file.content
    if (file.path === 'src/App.tsx') {
      content = patchAppForPreview(content, activeRoute)
    }
    files[target] = content
  }

  files['/index.tsx'] = INDEX_TSX

  if (!files['/App.tsx'] || !files['/styles.css']) return null

  return files
}

export function previewBundleKey(buildId: string, syncKey: number, activeRoute: string): string {
  return `${buildId}-${syncKey}-${activeRoute}`
}
