import * as projectFiles from '../projectFiles/projectFileService'
import { pageContentNeedsStyleRepair } from './agentDesignRepair'
import type { BuildPlan, FileOperation } from './types'

const PAGE_PATH_RE = /^src\/pages\/[A-Za-z0-9_-]+\.tsx$/
const PLACEHOLDER_RE = /(\.{3}|TODO|FIXME|placeholder|\.\.\.\s*rest|\.\.\.\s*etc)/i
const DESIGN_CSS_MARKERS = ['.btn-primary', '.hero-premium', '.hero ', '.card-premium', '.login-shell']

export interface StudioQualityIssue {
  path: string
  code: 'empty' | 'placeholder' | 'unstyled_page' | 'missing_css' | 'invalid_tsx'
  message: string
}

export interface StudioQualityReport {
  ok: boolean
  issues: StudioQualityIssue[]
  warnings: StudioQualityIssue[]
}

function issue(
  path: string,
  code: StudioQualityIssue['code'],
  message: string,
): StudioQualityIssue {
  return { path, code, message }
}

function validateTsxSyntax(path: string, content: string): StudioQualityIssue | null {
  if (!path.endsWith('.tsx') && !path.endsWith('.ts')) return null
  const opens = (content.match(/\{/g) ?? []).length
  const closes = (content.match(/\}/g) ?? []).length
  if (Math.abs(opens - closes) > 2) {
    return issue(path, 'invalid_tsx', 'Unbalanced braces — file may not compile')
  }
  if (path.endsWith('.tsx') && !content.includes('export ')) {
    return issue(path, 'invalid_tsx', 'Missing export — page/component may not load')
  }
  return null
}

function projectHasDesignCss(buildId: string): boolean {
  const css = projectFiles.readFile(buildId, 'src/styles.css')?.content ?? ''
  return DESIGN_CSS_MARKERS.some((m) => css.includes(m))
}

function planTouchesStyles(plan: BuildPlan): boolean {
  return plan.fileOperations.some((o) => o.path === 'src/styles.css' && o.type !== 'delete')
}

function validateFileOp(op: FileOperation): StudioQualityIssue[] {
  const found: StudioQualityIssue[] = []
  const content = op.afterContent ?? ''

  if (op.type === 'delete') return found

  if (!content.trim()) {
    found.push(issue(op.path, 'empty', 'File would be empty'))
    return found
  }

  if (PLACEHOLDER_RE.test(content)) {
    found.push(issue(op.path, 'placeholder', 'Contains placeholder or incomplete content'))
  }

  const syntax = validateTsxSyntax(op.path, content)
  if (syntax) found.push(syntax)

  if (PAGE_PATH_RE.test(op.path) && pageContentNeedsStyleRepair(content)) {
    found.push(issue(op.path, 'unstyled_page', 'Page lacks design classes (className / premium layout)'))
  }

  return found
}

function validateAppRoutes(buildId: string, plan: BuildPlan): StudioQualityIssue[] {
  const issues: StudioQualityIssue[] = []
  const newPages = plan.fileOperations
    .filter((o) => PAGE_PATH_RE.test(o.path) && o.type !== 'delete')
    .map((o) => {
      const name = o.path.match(/\/pages\/(\w+)\.tsx$/)?.[1]
      return name ? { path: o.path, component: name } : null
    })
    .filter((p): p is { path: string; component: string } => p !== null)

  if (!newPages.length) return issues

  const appContent =
    plan.fileOperations.find((o) => o.path === 'src/App.tsx')?.afterContent ??
    projectFiles.readFile(buildId, 'src/App.tsx')?.content ??
    ''

  for (const page of newPages) {
    if (!appContent.includes(page.component)) {
      issues.push(
        issue(
          'src/App.tsx',
          'invalid_tsx',
          `Route for ${page.component} missing in App.tsx`,
        ),
      )
    }
  }
  return issues
}

/** Block apply when output would be broken, empty, or unstyled amateur HTML. */
export function validatePlanQuality(buildId: string, plan: BuildPlan): StudioQualityReport {
  const issues: StudioQualityIssue[] = []
  const warnings: StudioQualityIssue[] = []

  if (!plan.fileOperations.length) {
    issues.push(issue('(plan)', 'empty', 'No file operations in plan'))
    return { ok: false, issues, warnings }
  }

  const pageOps = plan.fileOperations.filter((o) => PAGE_PATH_RE.test(o.path) && o.type !== 'delete')
  const pageTouched = pageOps.length > 0
  const stylesInPlan = planTouchesStyles(plan)

  for (const op of plan.fileOperations) {
    const opIssues = validateFileOp(op)
    for (const i of opIssues) {
      issues.push(i)
    }
  }

  issues.push(...validateAppRoutes(buildId, plan))

  if (pageTouched && !stylesInPlan && !projectHasDesignCss(buildId)) {
    const hasUnstyled = pageOps.some((o) => pageContentNeedsStyleRepair(o.afterContent))
    if (hasUnstyled) {
      issues.push(
        issue(
          'src/styles.css',
          'missing_css',
          'UI pages need src/styles.css with the design system in the same apply',
        ),
      )
    }
  }

  return { ok: issues.length === 0, issues, warnings }
}

export function formatQualityIssues(issues: StudioQualityIssue[], lang: 'es' | 'en'): string {
  if (!issues.length) return ''
  const header =
    lang === 'es'
      ? 'No apliqué cambios porque no pasaron el control de calidad:'
      : 'Did not apply — quality check failed:'
  const lines = issues.slice(0, 4).map((i) => `· ${i.path}: ${i.message}`)
  return [header, ...lines].join('\n')
}
