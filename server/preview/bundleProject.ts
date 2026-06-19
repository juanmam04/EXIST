import { existsSync } from 'node:fs'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as esbuild from 'esbuild'

// Side-effect imports so Vercel NFT traces these packages into the serverless function.
import 'react'
import 'react/jsx-runtime'
import 'react-dom'
import 'react-dom/client'
import 'react-router-dom'

const ENTRY = 'index.tsx'
const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url))
const GENERATED_VENDOR = path.join(MODULE_DIR, 'generated', 'vendor.mjs')

const VENDOR_ALIASES = {
  react: GENERATED_VENDOR,
  'react/jsx-runtime': GENERATED_VENDOR,
  'react-dom': GENERATED_VENDOR,
  'react-dom/client': GENERATED_VENDOR,
  'react-router-dom': GENERATED_VENDOR,
} as const

function findPackageRoot(): string {
  const candidates = [process.cwd(), path.resolve(MODULE_DIR, '../..'), '/var/task']
  for (const root of candidates) {
    if (existsSync(path.join(root, 'node_modules', 'react', 'package.json'))) {
      return root
    }
  }
  return candidates[1]
}

const PACKAGE_ROOT = findPackageRoot()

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

function previewWorkRoot(): string {
  if (process.env.VERCEL === '1') {
    return path.join(os.tmpdir(), 'exist-preview-work')
  }
  return path.join(PACKAGE_ROOT, '.preview-work')
}

async function writeProjectToTemp(files: Record<string, string>): Promise<{ dir: string; entry: string }> {
  const previewRoot = previewWorkRoot()
  await fs.mkdir(previewRoot, { recursive: true })
  const dir = await fs.mkdtemp(path.join(previewRoot, 'run-'))
  for (const [filePath, content] of Object.entries(files)) {
    const normalized = normalizePath(filePath)
    const full = path.join(dir, normalized)
    await fs.mkdir(path.dirname(full), { recursive: true })
    await fs.writeFile(full, content, 'utf8')
  }
  const entry = path.join(dir, ENTRY)
  if (!existsSync(entry)) {
    await fs.rm(dir, { recursive: true, force: true })
    throw new Error('Missing index.tsx entry for preview bundle')
  }
  return { dir, entry }
}

function hasNodeModulesVendor(): boolean {
  if (process.env.VERCEL === '1') return false
  return existsSync(path.join(PACKAGE_ROOT, 'node_modules', 'react', 'package.json'))
}

/**
 * Bundle a generated EXIST project into a single ESM script for iframe preview.
 * Resolves React from node_modules when present; otherwise aliases to build-time vendor.mjs.
 */
export async function bundlePreviewProject(input: PreviewBundleInput): Promise<PreviewBundleOutput> {
  const fileMap: Record<string, string> = {}
  for (const [filePath, content] of Object.entries(input.files)) {
    fileMap[normalizePath(filePath)] = content
  }

  const { dir, entry } = await writeProjectToTemp(fileMap)

  try {
    const useVendorAlias =
      process.env.EXIST_PREVIEW_FORCE_VENDOR === '1' || !hasNodeModulesVendor()
    if (useVendorAlias && !existsSync(GENERATED_VENDOR)) {
      throw new Error(
        'Preview vendor missing: run npm run build:preview-vendor before deploy.',
      )
    }

    const nodeModules = path.join(PACKAGE_ROOT, 'node_modules')
    const outdir = path.join(dir, '.esbuild-out')
    const result = await esbuild.build({
      absWorkingDir: dir,
      nodePaths: [nodeModules],
      entryPoints: [entry],
      outdir,
      bundle: true,
      write: false,
      format: 'esm',
      target: 'es2020',
      jsx: 'automatic',
      logLevel: 'silent',
      ...(useVendorAlias ? { alias: VENDOR_ALIASES } : {}),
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

    if (!js.trim()) throw new Error('Preview bundle produced no JavaScript output')

    return { js: js.trim(), css }
  } finally {
    await fs.rm(dir, { recursive: true, force: true }).catch(() => {})
  }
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
