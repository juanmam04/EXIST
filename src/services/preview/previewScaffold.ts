import type { BuildContext } from '../buildStudio/types'
import * as projectFiles from '../projectFiles/projectFileService'
import { regenerateAppTsx } from '../projectFiles/appTsxGenerator'
import { appendMobileCss, patchIndexHtmlViewport } from '../projectFiles/mobileShell'
import { parseAppConfig } from '../projectFiles/projectTemplates'

function viteConfigTs(): string {
  return `import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: false },
})
`
}

function tsconfigJson(): string {
  return JSON.stringify(
    {
      compilerOptions: {
        target: 'ES2022',
        lib: ['ES2022', 'DOM', 'DOM.Iterable'],
        module: 'ESNext',
        skipLibCheck: true,
        moduleResolution: 'bundler',
        jsx: 'react-jsx',
        strict: true,
        noEmit: true,
      },
      include: ['src'],
    },
    null,
    2,
  )
}

/** Ensure generated projects can run in the live preview Vite server. */
export function ensurePreviewScaffold(buildId: string, ctx: BuildContext): string[] {
  const touched: string[] = []

  if (!projectFiles.fileExists(buildId, 'vite.config.ts')) {
    projectFiles.writeFile(buildId, 'vite.config.ts', viteConfigTs(), 'system')
    touched.push('vite.config.ts')
  }

  if (!projectFiles.fileExists(buildId, 'tsconfig.json')) {
    projectFiles.writeFile(buildId, 'tsconfig.json', tsconfigJson(), 'system')
    touched.push('tsconfig.json')
  }

  const appTsx = regenerateAppTsx(buildId)
  if (appTsx) {
    const current = projectFiles.readFile(buildId, 'src/App.tsx')?.content ?? ''
    if (current !== appTsx) {
      projectFiles.writeFile(buildId, 'src/App.tsx', appTsx, 'system')
      touched.push('src/App.tsx')
    }
  }

  const indexPath = 'index.html'
  const indexFile = projectFiles.readFile(buildId, indexPath)
  if (indexFile) {
    const patched = patchIndexHtmlViewport(indexFile.content)
    if (patched !== indexFile.content) {
      projectFiles.writeFile(buildId, indexPath, patched, 'system')
      touched.push(indexPath)
    }
  }

  const stylesPath = 'src/styles.css'
  const stylesFile = projectFiles.readFile(buildId, stylesPath)
  if (stylesFile) {
    const patched = appendMobileCss(stylesFile.content)
    if (patched !== stylesFile.content) {
      projectFiles.writeFile(buildId, stylesPath, patched, 'system')
      touched.push(stylesPath)
    }
  }

  const configContent = projectFiles.readFile(buildId, 'src/config/appConfig.ts')?.content
  const config = configContent ? parseAppConfig(configContent) : null
  if (config && !projectFiles.fileExists(buildId, 'src/main.tsx')) {
    projectFiles.writeFile(
      buildId,
      'src/main.tsx',
      `import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
`,
      'system',
    )
    touched.push('src/main.tsx')
  }

  void ctx
  return touched
}

export function collectPreviewFiles(buildId: string): { path: string; content: string }[] {
  return projectFiles.listFiles(buildId).map((f) => ({ path: f.path, content: f.content }))
}
