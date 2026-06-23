import type { BuildContext } from '../buildStudio/types'
import {
  normalizeDesignVariant,
  variantStylesCss,
  type DesignVariant,
} from '../buildStudio/designVariants'
import { defaultAppConfig, parseAppConfig } from '../projectFiles/projectTemplates'
import * as projectFiles from '../projectFiles/projectFileService'
import { MOBILE_CSS_MARKER, appendMobileCss } from '../projectFiles/mobileShell'
import type { BuildPlan, FileOperation } from './types'

const PAGE_PATH_RE = /^src\/pages\/[A-Za-z0-9_-]+\.tsx$/

export function pageContentNeedsStyleRepair(content: string): boolean {
  if (!content.includes('export function')) return false
  const hasClassName = /className=/.test(content)
  const hasBareInput = /<input(?![^>]*className)/i.test(content)
  const hasBareForm = /<form(?![^>]*className)/i.test(content)
  const hasNativeButton = /<button[\s>]/i.test(content)
  const missingShell = !content.includes('login-shell') && !content.includes('login-form premium')
  if (hasBareInput || hasBareForm || hasNativeButton) return true
  if (!hasClassName && /<(form|section|main|article|header|nav)\b/i.test(content)) return true
  if (missingShell && /Login/i.test(content) && hasBareInput) return true
  return false
}

function injectLoginStyleClasses(tsx: string): string {
  let next = tsx

  if (!next.includes("from '../components/Button'") && !next.includes('from "../components/Button"')) {
    next = next.replace(
      /^(import[\s\S]*?)(\nexport function Login)/m,
      (full, imports: string, exportLine: string) => {
        if (imports.includes('Button')) return full
        return `${imports}\nimport { Button } from '../components/Button'${exportLine}`
      },
    )
    if (!next.includes('Button')) {
      next = `import { Button } from '../components/Button'\n${next}`
    }
  }

  if (!next.includes('login-shell')) {
    next = next.replace(
      /return\s*\(\s*([\s\S]*?)\s*\)\s*;?\s*\n\}/,
      (match, body: string) => {
        const trimmed = body.trim()
        if (trimmed.includes('login-shell')) return match
        if (/^<Layout[\s\S]*<\/Layout>$/m.test(trimmed)) {
          return match.replace(
            /(<Layout[^>]*>)([\s\S]*)(<\/Layout>)/,
            `$1\n      <div className="login-shell"><div className="login-card">$2</div></div>\n    $3`,
          )
        }
        return `return (\n    <div className="login-shell"><div className="login-card">\n      ${trimmed}\n    </div></div>\n  )\n}`
      },
    )
  }

  next = next.replace(/<form(?![^>]*className)(\s[^>]*)?>/gi, '<form className="login-form premium"$1>')
  next = next.replace(
    /<input(?![^>]*className)(\s[^>]*)?\/?>/gi,
    '<input className="login-field"$1 />',
  )
  next = next.replace(/<button(?![^>]*className)(\s[^>]*)>([\s\S]*?)<\/button>/gi, '<Button$1>$2</Button>')

  if (!next.includes('login-title') && /<h1/i.test(next)) {
    next = next.replace(/<h1([^>]*)>/i, '<h1 className="login-title"$1>')
  }

  return next
}

function injectGenericPageStyleClasses(path: string, tsx: string): string {
  let next = tsx
  const pageName = path.match(/\/pages\/(\w+)\.tsx$/)?.[1] ?? 'Page'
  const shellClass = `${pageName.toLowerCase()}-shell`
  const cardClass = `${pageName.toLowerCase()}-card`

  if (!next.includes(shellClass) && /return\s*\(/.test(next)) {
    next = next.replace(
      /return\s*\(\s*([\s\S]*?)\s*\)\s*;?\s*\n\}/,
      (match, body: string) => {
        const trimmed = body.trim()
        if (trimmed.includes(shellClass)) return match
        if (/^<Layout[\s\S]*<\/Layout>$/m.test(trimmed)) {
          return match.replace(
            /(<Layout[^>]*>)([\s\S]*)(<\/Layout>)/,
            `$1\n      <div className="${shellClass}"><div className="${cardClass} page-content">$2</div></div>\n    $3`,
          )
        }
        return `return (\n    <div className="${shellClass}"><div className="${cardClass} page-content">\n      ${trimmed}\n    </div></div>\n  )\n}`
      },
    )
  }

  next = next.replace(/<form(?![^>]*className)(\s[^>]*)?>/gi, '<form className="form-premium"$1>')
  next = next.replace(
    /<input(?![^>]*className)(\s[^>]*)?\/?>/gi,
    '<input className="field-premium"$1 />',
  )
  next = next.replace(
    /<button(?![^>]*className)(\s[^>]*)>([\s\S]*?)<\/button>/gi,
    '<button className="btn-primary"$1>$2</button>',
  )
  if (!next.includes('page-title') && /<h1/i.test(next)) {
    next = next.replace(/<h1([^>]*)>/i, '<h1 className="page-title"$1>')
  }
  return next
}

function repairPageContent(path: string, content: string): string {
  if (!PAGE_PATH_RE.test(path)) return content
  if (!pageContentNeedsStyleRepair(content)) return content
  if (path.includes('Login.tsx')) return injectLoginStyleClasses(content)
  return injectGenericPageStyleClasses(path, content)
}

function ensureStylesForRepair(
  buildId: string,
  ctx: BuildContext,
  variant: DesignVariant,
): { before: string; after: string } | null {
  const before = projectFiles.readFile(buildId, 'src/styles.css')?.content ?? ''
  const configContent = projectFiles.readFile(buildId, 'src/config/appConfig.ts')?.content
  const config = configContent ? parseAppConfig(configContent) : defaultAppConfig(ctx)
  const accent = config?.theme.accentColor || '#0A84FF'

  let after = before
  if (!after.includes(MOBILE_CSS_MARKER)) {
    after = appendMobileCss(
      after.trim() ||
        `:root { --accent: ${accent}; --bg: #0a0a0a; --text: #f5f5f5; --muted: #a1a1aa; }\nbody { margin: 0; font-family: system-ui, sans-serif; background: var(--bg); color: var(--text); }`,
    )
  }

  after = variantStylesCss(variant, after, accent)

  if (!after.includes('.login-field')) {
    after += `
.login-field { width: 100%; padding: 0.75rem 0.9rem; border-radius: 0.65rem; border: 1px solid #3f3f46; background: #09090b; color: var(--text); font-size: 0.95rem; }
.login-field:focus { outline: 2px solid color-mix(in srgb, var(--accent) 45%, transparent); border-color: var(--accent); }
.field-premium { width: 100%; padding: 0.75rem 0.9rem; border-radius: 0.65rem; border: 1px solid #3f3f46; background: #09090b; color: var(--text); }
.form-premium { display: flex; flex-direction: column; gap: 1rem; }
.page-content { padding: 1.5rem; max-width: 48rem; margin: 0 auto; }
.page-title { font-size: 1.75rem; font-weight: 600; margin-bottom: 1rem; }
`
  }

  if (after === before) return null
  return { before, after }
}

function upsertFileOp(
  buildId: string,
  ops: FileOperation[],
  path: string,
  description: string,
  after: string,
  before?: string,
): void {
  const idx = ops.findIndex((o) => o.path === path)
  const exists = projectFiles.fileExists(buildId, path) || idx >= 0
  const op: FileOperation = {
    type: exists ? 'update' : 'create',
    path,
    description,
    afterContent: after,
    beforeContent: idx >= 0 ? ops[idx]!.beforeContent : before,
  }
  if (idx >= 0) ops[idx] = op
  else ops.push(op)
}

/**
 * Agentes a veces escriben JSX/HTML sin className ni src/styles.css — el preview queda sin diseño.
 * Repara páginas afectadas y asegura CSS mobile + premium antes de aplicar el plan.
 */
export function repairAgentDesignPlan(buildId: string, ctx: BuildContext, plan: BuildPlan): BuildPlan {
  const ops = [...plan.fileOperations]
  let repairedPages = false

  for (let i = 0; i < ops.length; i++) {
    const op = ops[i]!
    if (!PAGE_PATH_RE.test(op.path) || op.type === 'delete') continue
    const repaired = repairPageContent(op.path, op.afterContent)
    if (repaired !== op.afterContent) {
      ops[i] = { ...op, afterContent: repaired, description: `${op.description} (styled)` }
      repairedPages = true
    } else if (pageContentNeedsStyleRepair(op.afterContent)) {
      repairedPages = true
    }
  }

  const pageTouched = ops.some((o) => PAGE_PATH_RE.test(o.path) && o.type !== 'delete')
  const stylesTouched = ops.some((o) => o.path === 'src/styles.css')
  if (!pageTouched && !repairedPages) return { ...plan, fileOperations: ops }

  const configContent = projectFiles.readFile(buildId, 'src/config/appConfig.ts')?.content
  const config = configContent ? parseAppConfig(configContent) : defaultAppConfig(ctx)
  const variant = normalizeDesignVariant(
    repairedPages || !stylesTouched ? 'premium' : (config?.theme.style ?? 'default'),
  )

  if (repairedPages || (pageTouched && !stylesTouched)) {
    const stylePatch = ensureStylesForRepair(buildId, ctx, variant)
    if (stylePatch) {
      const existingStyleOp = ops.find((o) => o.path === 'src/styles.css')
      const beforeStyles = existingStyleOp?.beforeContent ?? stylePatch.before
      upsertFileOp(
        buildId,
        ops,
        'src/styles.css',
        'Design system CSS (mobile shell + premium)',
        stylePatch.after,
        beforeStyles,
      )
    }

    const loginOp = ops.find((o) => o.path === 'src/pages/Login.tsx')
    if (loginOp && loginOp.type !== 'delete') {
      const repairedLogin = injectLoginStyleClasses(loginOp.afterContent)
      if (repairedLogin !== loginOp.afterContent) {
        const idx = ops.indexOf(loginOp)
        ops[idx] = { ...loginOp, afterContent: repairedLogin, description: `${loginOp.description} (styled)` }
      }
    }
  }

  return { ...plan, fileOperations: ops }
}

function uid(): string {
  return crypto.randomUUID()
}

/** Instant local fix when pages lack CSS — no vision agent / timeout. */
export function buildLocalStyleRepairPlan(
  buildId: string,
  ctx: BuildContext,
  screen: string,
  language: 'es' | 'en',
): BuildPlan | null {
  const pagePath =
    screen === 'login'
      ? 'src/pages/Login.tsx'
      : screen === 'home'
        ? 'src/pages/Home.tsx'
        : `src/pages/${screen.charAt(0).toUpperCase()}${screen.slice(1)}.tsx`

  const before = projectFiles.readFile(buildId, pagePath)?.content
  if (!before) return null

  const after = repairPageContent(pagePath, before)
  if (!pageContentNeedsStyleRepair(before) && after === before) return null

  const plan: BuildPlan = {
    id: uid(),
    intent: 'improve_screen_design',
    title: language === 'es' ? 'Arreglar estilos' : 'Fix styles',
    summary:
      language === 'es'
        ? 'Vi el problema: la pantalla estaba sin CSS. Aplico diseño premium ahora.'
        : 'I see the issue: the screen had no CSS. Applying premium design now.',
    affectedAreas: ['UI'],
    fileOperations: [
      {
        type: 'update',
        path: pagePath,
        description: language === 'es' ? 'Pantalla con estilos premium' : 'Screen with premium styles',
        afterContent: after,
        beforeContent: before,
      },
    ],
    requiresConfirmation: false,
    canAutoApply: true,
    readOnly: false,
    riskLevel: 'low',
    command: '',
    language,
    screen,
  }

  return repairAgentDesignPlan(buildId, ctx, plan)
}
