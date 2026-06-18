import type { SandpackFiles } from '@codesandbox/sandpack-react'
import type { BuildContext } from '../buildStudio/types'
import { previewRouteToPath } from '../projectFiles/appTsxGenerator'
import { ensurePreviewScaffold, collectPreviewFiles } from './previewScaffold'

const SKIP_PATHS = new Set(['vite.config.ts', 'tsconfig.json', 'package.json', 'src/main.tsx'])

const INDEX_TSX = `import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import App from './App'

const root = createRoot(document.getElementById('root')!)
root.render(
  <StrictMode>
    <App />
  </StrictMode>,
)
`

function patchAppForSandpack(appSource: string, activeRoute: string): string {
  const entry = previewRouteToPath(activeRoute)
  let next = appSource
  if (next.includes('BrowserRouter')) {
    next = next.replace(
      /import \{([^}]*)\} from 'react-router-dom'/,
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

/** Map Vite-style project paths to Sandpack react-ts (CRA) layout. */
export function toSandpackPath(projectPath: string): string | null {
  if (SKIP_PATHS.has(projectPath)) return null
  if (projectPath === 'index.html') return '/public/index.html'
  if (projectPath === 'src/App.tsx') return '/App.tsx'
  if (projectPath === 'src/styles.css') return '/styles.css'
  if (projectPath.startsWith('src/')) return `/${projectPath.slice(4)}`
  return null
}

function toSandpackHtml(html: string): string {
  return html.replace(/<script[^>]*src=["']\/src\/main\.tsx["'][^>]*>\s*<\/script>\s*/i, '')
}

const DEFAULT_HTML = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
    <title>Preview</title>
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>
`

export function buildSandpackFiles(
  buildId: string,
  ctx: BuildContext,
  activeRoute: string,
): SandpackFiles | null {
  ensurePreviewScaffold(buildId, ctx)
  const raw = collectPreviewFiles(buildId)
  if (!raw.length || !raw.some((f) => f.path === 'src/pages/Home.tsx' || f.path.endsWith('/Home.tsx'))) {
    return null
  }

  const files: SandpackFiles = {}
  let htmlFromProject: string | null = null

  for (const file of raw) {
    const target = toSandpackPath(file.path)
    if (!target) continue

    if (file.path === 'index.html') {
      htmlFromProject = file.content
      continue
    }

    let content = file.content
    if (file.path === 'src/App.tsx') {
      content = patchAppForSandpack(content, activeRoute)
    }
    files[target] = content
  }

  files['/index.tsx'] = INDEX_TSX
  files['/public/index.html'] = toSandpackHtml(htmlFromProject ?? DEFAULT_HTML)

  if (!files['/App.tsx'] || !files['/styles.css']) {
    return null
  }

  return files
}

export function sandpackBundleKey(buildId: string, syncKey: number, activeRoute: string): string {
  return `${buildId}-${syncKey}-${activeRoute}`
}
