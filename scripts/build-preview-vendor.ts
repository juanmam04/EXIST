/**
 * Pre-bundle React vendor for preview when Vercel serverless lacks node_modules.
 * Run: npm run build:preview-vendor (also runs during npm run build)
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as esbuild from 'esbuild'
import * as React from 'react'
import * as ReactDOMClient from 'react-dom/client'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT_DIR = path.join(ROOT, 'server', 'preview', 'generated')
const OUT_FILE = path.join(OUT_DIR, 'vendor.mjs')

function exportLines(ns: object, ref: string, skip = new Set<string>()): string {
  return Object.keys(ns)
    .filter((key) => key !== 'default' && !skip.has(key) && /^[A-Za-z_$][\w$]*$/.test(key))
    .map((key) => `export const ${key} = ${ref}.${key}`)
    .join('\n')
}

const VENDOR_ENTRY = `
import * as React from 'react'
import * as ReactDOMClient from 'react-dom/client'
import { jsx, jsxs, Fragment } from 'react/jsx-runtime'
export * from 'react-router-dom'
export { jsx, jsxs, Fragment }
${exportLines(React, 'React', new Set(['Fragment']))}
${exportLines(ReactDOMClient, 'ReactDOMClient', new Set(['version']))}
`

async function main(): Promise<void> {
  const result = await esbuild.build({
    absWorkingDir: ROOT,
    stdin: {
      contents: VENDOR_ENTRY,
      loader: 'ts',
      resolveDir: ROOT,
    },
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'browser',
    target: 'es2020',
    jsx: 'automatic',
    logLevel: 'info',
  })

  if (result.errors.length > 0) {
    console.error(result.errors)
    process.exit(1)
  }

  const js = result.outputFiles[0]?.text
  if (!js) {
    console.error('No vendor output')
    process.exit(1)
  }

  mkdirSync(OUT_DIR, { recursive: true })
  writeFileSync(OUT_FILE, js, 'utf8')
  console.log(`Wrote ${OUT_FILE} (${js.length} bytes)`)
}

void main()
