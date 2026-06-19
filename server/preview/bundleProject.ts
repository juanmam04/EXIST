import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import * as esbuild from 'esbuild'

const EXIST_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const require = createRequire(import.meta.url)
const ENTRY = 'index.tsx'

export interface PreviewBundleInput {
  /** Flat paths: `App.tsx`, `pages/Home.tsx`, `index.tsx`, … */
  files: Record<string, string>
}

export interface PreviewBundleOutput {
  js: string
  css: string
}

function normalizePath(filePath: string): string {
  return filePath.replace(/\\/g, '/').replace(/^\//, '')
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

function resolveProjectFile(filePath: string, files: Record<string, string>): string | null {
  const base = normalizePath(filePath)
  const candidates = [
    base,
    `${base}.tsx`,
    `${base}.ts`,
    `${base}.jsx`,
    `${base}.js`,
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

function resolveNodeModule(spec: string): string {
  return require.resolve(spec, { paths: [EXIST_ROOT] })
}

function loaderFor(filePath: string): esbuild.Loader {
  if (filePath.endsWith('.tsx')) return 'tsx'
  if (filePath.endsWith('.ts')) return 'ts'
  if (filePath.endsWith('.jsx')) return 'jsx'
  if (filePath.endsWith('.css')) return 'css'
  if (filePath.endsWith('.json')) return 'json'
  return 'js'
}

/**
 * Bundle a generated EXIST project for iframe preview using real node_modules (React 19, RRD 7).
 * Runs on the server — same dependency graph as the local Vite preview.
 */
export async function bundlePreviewProject(input: PreviewBundleInput): Promise<PreviewBundleOutput> {
  const fileMap: Record<string, string> = {}
  for (const [filePath, content] of Object.entries(input.files)) {
    fileMap[normalizePath(filePath)] = content
  }

  if (!fileMap[ENTRY]) {
    throw new Error('Missing index.tsx entry for preview bundle')
  }

  const plugin: esbuild.Plugin = {
    name: 'exist-preview-project',
    setup(build) {
      build.onResolve({ filter: /^\/?index\.tsx$/ }, () => ({
        path: ENTRY,
        namespace: 'exist-project',
      }))

      build.onResolve({ filter: /.*/ }, (args) => {
        if (args.namespace === 'exist-project' && !args.path.startsWith('.')) {
          try {
            return { path: resolveNodeModule(args.path), namespace: 'file' }
          } catch {
            return { errors: [{ text: `Cannot resolve package "${args.path}"` }] }
          }
        }

        if (args.path.startsWith('.')) {
          const importer = args.importer ? normalizePath(args.importer) : ENTRY
          const resolved = resolveRelative(importer, args.path)
          const hit = resolveProjectFile(resolved, fileMap)
          if (hit) return { path: hit, namespace: 'exist-project' }
          if (args.namespace === 'exist-project') {
            return { errors: [{ text: `Cannot resolve "${args.path}" from ${importer}` }] }
          }
        }

        return undefined
      })

      build.onLoad({ filter: /.*/, namespace: 'exist-project' }, (args) => {
        const contents = fileMap[args.path]
        if (contents === undefined) {
          return { errors: [{ text: `Missing project file: ${args.path}` }] }
        }
        if (args.path.endsWith('.css')) {
          return {
            contents: `const css = ${JSON.stringify(contents)};
if (typeof document !== 'undefined') {
  const el = document.createElement('style');
  el.textContent = css;
  document.head.appendChild(el);
}
export default css;`,
            loader: 'js',
          }
        }
        return { contents, loader: loaderFor(args.path) }
      })
    },
  }

  const result = await esbuild.build({
    absWorkingDir: EXIST_ROOT,
    entryPoints: [ENTRY],
    bundle: true,
    write: false,
    format: 'esm',
    target: 'es2020',
    jsx: 'automatic',
    plugins: [plugin],
    logLevel: 'silent',
  })

  if (result.errors.length > 0) {
    throw new Error(result.errors.map((e) => e.text).join('\n'))
  }

  let js = ''
  let css = ''
  for (const file of result.outputFiles) {
    if (file.path.endsWith('.css')) css += file.text
    else js += file.text
  }

  if (!js) throw new Error('Preview bundle produced no JavaScript output')

  return { js, css }
}

export function buildPreviewHtml(js: string, css: string, title: string): string {
  const safeTitle = title.replace(/[<>&]/g, '')
  const safeCss = css.replace(/<\/style/gi, '<\\/style')
  const safeJs = js.replace(/<\/script/gi, '<\\/script')

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />
  <title>${safeTitle}</title>
  <style>html,body,#root{margin:0;min-height:100%;width:100%}${safeCss ? `\n${safeCss}` : ''}</style>
  <script>
    (function () {
      function show(msg) {
        var el = document.getElementById('exist-preview-error');
        if (!el) {
          el = document.createElement('pre');
          el.id = 'exist-preview-error';
          el.style.cssText = 'position:fixed;inset:12px;z-index:9999;padding:12px;margin:0;background:#1a0a0a;color:#fca5a5;font:12px/1.5 ui-monospace,monospace;border:1px solid #7f1d1d;border-radius:8px;overflow:auto;white-space:pre-wrap;';
          document.body.appendChild(el);
        }
        el.textContent = msg;
      }
      window.addEventListener('error', function (e) { show((e.error && e.error.stack) || e.message || 'Runtime error'); });
      window.addEventListener('unhandledrejection', function (e) {
        var r = e.reason;
        show((r && r.stack) || (r && r.message) || String(r || 'Unhandled rejection'));
      });
    })();
  </script>
</head>
<body>
  <div id="root"></div>
  <script type="module">${safeJs}</script>
</body>
</html>`
}
