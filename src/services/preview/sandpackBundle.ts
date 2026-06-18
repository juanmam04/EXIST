import type { SandpackFiles } from '@codesandbox/sandpack-react'
import type { BuildContext } from '../buildStudio/types'
import { previewRouteToPath } from '../projectFiles/appTsxGenerator'
import { ensurePreviewScaffold, collectPreviewFiles } from './previewScaffold'

const SKIP_PATHS = new Set(['vite.config.ts', 'tsconfig.json', 'package.json', 'index.html'])

function sandpackPath(projectPath: string): string {
  return projectPath.startsWith('/') ? projectPath : `/${projectPath}`
}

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

  for (const file of raw) {
    if (SKIP_PATHS.has(file.path)) continue
    let content = file.content
    if (file.path === 'src/App.tsx') {
      content = patchAppForSandpack(content, activeRoute)
    }
    files[sandpackPath(file.path)] = content
  }

  if (!files['/src/main.tsx']) {
    files['/src/main.tsx'] = `import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
`
  }

  return files
}

export function sandpackBundleKey(buildId: string, syncKey: number, activeRoute: string): string {
  return `${buildId}-${syncKey}-${activeRoute}`
}
