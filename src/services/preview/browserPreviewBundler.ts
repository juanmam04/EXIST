import * as esbuild from 'esbuild-wasm'
import esbuildWasmUrl from 'esbuild-wasm/esbuild.wasm?url'

const ENTRY = 'index.tsx'

let esbuildReady: Promise<void> | null = null

function ensureEsbuild(): Promise<void> {
  if (!esbuildReady) {
    esbuildReady = esbuild.initialize({ wasmURL: esbuildWasmUrl })
  }
  return esbuildReady
}

function normalizePath(path: string): string {
  const p = path.replace(/\\/g, '/').replace(/^\//, '')
  return p || ENTRY
}

function resolveRelative(importer: string, spec: string): string {
  const baseParts = normalizePath(importer).split('/').slice(0, -1)
  for (const seg of spec.split('/')) {
    if (!seg || seg === '.') continue
    if (seg === '..') baseParts.pop()
    else baseParts.push(seg)
  }
  return baseParts.join('/')
}

function resolveProjectFile(path: string, files: Record<string, string>): string | null {
  const base = normalizePath(path)
  const candidates = [
    base,
    `${base}.tsx`,
    `${base}.ts`,
    `${base}.css`,
    `${base}.json`,
    `${base}/index.tsx`,
    `${base}/index.ts`,
  ]
  for (const candidate of candidates) {
    if (files[candidate] !== undefined) return candidate
  }
  return null
}

function esmShUrl(spec: string): string {
  switch (spec) {
    case 'react':
      return 'https://esm.sh/react@19.2.6'
    case 'react-dom':
      return 'https://esm.sh/react-dom@19.2.6'
    case 'react-dom/client':
      return 'https://esm.sh/react-dom@19.2.6/client'
    case 'react-router-dom':
      return 'https://esm.sh/react-router-dom@7.17.0?external=react,react-dom'
    case 'react/jsx-runtime':
      return 'https://esm.sh/react@19.2.6/jsx-runtime'
    default:
      return `https://esm.sh/${spec}`
  }
}

function isBarePackage(spec: string): boolean {
  if (spec.startsWith('.') || spec.startsWith('/') || spec.includes(':')) return false
  if (/\.(tsx?|jsx?|css|json|html|svg|png|jpe?g|gif|webp|woff2?)$/i.test(spec)) return false
  return true
}

function loaderFor(path: string): esbuild.Loader {
  if (path.endsWith('.tsx')) return 'tsx'
  if (path.endsWith('.ts')) return 'ts'
  if (path.endsWith('.css')) return 'css'
  if (path.endsWith('.json')) return 'json'
  return 'js'
}

export async function bundlePreviewInBrowser(files: Record<string, string>): Promise<string> {
  await ensureEsbuild()

  const fileMap: Record<string, string> = {}
  for (const [path, content] of Object.entries(files)) {
    fileMap[normalizePath(path)] = content
  }

  if (!fileMap[ENTRY]) {
    throw new Error('Missing index.tsx entry for preview bundle')
  }

  const plugin: esbuild.Plugin = {
    name: 'exist-preview-fs',
    setup(build) {
      build.onResolve({ filter: /^\/?index\.tsx$/ }, () => ({
        path: ENTRY,
        namespace: 'exist-fs',
      }))

      build.onResolve({ filter: /.*/ }, (args) => {
        if (args.namespace === 'esm-sh') return undefined

        if (args.path.startsWith('.')) {
          const importer = args.importer ? normalizePath(args.importer) : ENTRY
          const resolved = resolveRelative(importer, args.path)
          const hit = resolveProjectFile(resolved, fileMap)
          if (!hit) {
            return { errors: [{ text: `Cannot resolve "${args.path}" from ${importer}` }] }
          }
          return { path: hit, namespace: 'exist-fs' }
        }

        const projectHit = resolveProjectFile(args.path, fileMap)
        if (projectHit) {
          return { path: projectHit, namespace: 'exist-fs' }
        }

        if (isBarePackage(args.path)) {
          return { path: args.path, namespace: 'esm-sh' }
        }

        return { errors: [{ text: `Cannot resolve "${args.path}"` }] }
      })

      build.onLoad({ filter: /.*/, namespace: 'esm-sh' }, async (args) => {
        const url = esmShUrl(args.path)
        const res = await fetch(url)
        if (!res.ok) {
          return { errors: [{ text: `Failed to fetch ${url} (${res.status})` }] }
        }
        return { contents: await res.text(), loader: 'js' }
      })

      build.onLoad({ filter: /.*/, namespace: 'exist-fs' }, (args) => {
        const contents = fileMap[args.path]
        if (contents === undefined) {
          return { errors: [{ text: `Missing file: ${args.path}` }] }
        }
        return { contents, loader: loaderFor(args.path) }
      })
    },
  }

  const result = await esbuild.build({
    entryPoints: [ENTRY],
    bundle: true,
    write: false,
    format: 'esm',
    target: 'es2020',
    jsx: 'automatic',
    plugins: [plugin],
  })

  if (result.errors.length > 0) {
    throw new Error(result.errors.map((e) => e.text).join('\n'))
  }

  const out = result.outputFiles[0]?.text
  if (!out) throw new Error('Preview bundle produced no output')
  return out
}

export function buildPreviewSrcDoc(bundledJs: string, title: string): string {
  const safeTitle = title.replace(/[<>&]/g, '')
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />
  <title>${safeTitle}</title>
  <style>html,body,#root{margin:0;min-height:100%;width:100%}</style>
</head>
<body>
  <div id="root"></div>
  <script type="module">${bundledJs}</script>
</body>
</html>`
}
