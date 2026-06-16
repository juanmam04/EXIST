import type { StudioState } from '../../types/studio'
import type { StudioBlock } from '../../types/studio'
import {
  HOME_PAGE_FILE,
  readBlocksFromFiles,
  readFileContent,
  readThemeFromFiles,
  scaffoldProjectFiles,
  STUDIO_CONFIG_FILE,
  THEME_FILE,
} from '../../lib/studioProjectFiles'

export interface ProjectInspection {
  fileCount: number
  theme: ReturnType<typeof readThemeFromFiles>
  blockCount: number
  blockTypes: string[]
  modules: string[]
  template: string
  hasPayments: boolean
  hasAuth: boolean
  hasAdmin: boolean
  unsyncedGit: boolean
  pendingBlockers: number
}

export interface AffectedFileMatch {
  path: string
  reason: string
  role: 'theme' | 'page' | 'component' | 'config' | 'module'
}

export function inspectProject(studio: StudioState): ProjectInspection {
  const blocks = readBlocksFromFiles(studio.files)
  const configRaw = readFileContent(studio.files, STUDIO_CONFIG_FILE)
  let modules = studio.modules
  let template = studio.template
  if (configRaw) {
    try {
      const cfg = JSON.parse(configRaw) as { modules?: string[]; template?: string }
      modules = cfg.modules ?? modules
      template = (cfg.template as StudioState['template']) ?? template
    } catch {
      /* keep defaults */
    }
  }

  return {
    fileCount: studio.files.length,
    theme: readThemeFromFiles(studio.files),
    blockCount: blocks.length,
    blockTypes: blocks.map((b) => b.type),
    modules,
    template,
    hasPayments: modules.includes('payments') || blocks.some((b) => b.type === 'pricing'),
    hasAuth: modules.includes('auth') || blocks.some((b) => b.type === 'auth'),
    hasAdmin: modules.includes('admin') || blocks.some((b) => b.type === 'admin'),
    unsyncedGit: !studio.gitStatus.synced,
    pendingBlockers: studio.launchBlockers.filter((b) => !b.resolved).length,
  }
}

export function findAffectedFiles(prompt: string, _studio: StudioState): AffectedFileMatch[] {
  const cmd = prompt.trim().toLowerCase()
  const matches: AffectedFileMatch[] = []

  const add = (path: string, reason: string, role: AffectedFileMatch['role']) => {
    if (!matches.some((m) => m.path === path)) matches.push({ path, reason, role })
  }

  if (/\b(color|azul|blue|rojo|red|verde|theme|estilo|premium|dark|bot[oó]n|button|cta)\b/.test(cmd)) {
    add(THEME_FILE, 'Contiene colores y estilo de botones', 'theme')
  }
  if (/\b(hero|landing|home|p[aá]gina|section|secci[oó]n|feature|layout)\b/.test(cmd)) {
    add(HOME_PAGE_FILE, 'Define bloques de la página principal', 'page')
  }
  if (/\b(auth|login|signup|sesi[oó]n)\b/.test(cmd)) {
    add(HOME_PAGE_FILE, 'Agregar bloque de auth al preview', 'page')
    add('src/pages/LoginPage.tsx', 'Página de login', 'component')
  }
  if (/\b(payment|pago|mercado|checkout|pricing)\b/.test(cmd)) {
    add(HOME_PAGE_FILE, 'Sección pricing/checkout', 'page')
    add('src/lib/payments/mercadoPago.ts', 'Integración de pagos', 'module')
  }
  if (/\b(admin|dashboard|panel)\b/.test(cmd)) {
    add(HOME_PAGE_FILE, 'Bloque admin en preview', 'page')
  }
  if (/\b(mobile|responsive|celular|arregl|fix|bug)\b/.test(cmd)) {
    add(THEME_FILE, 'Densidad y estilo responsive', 'theme')
    add(HOME_PAGE_FILE, 'Layout de bloques', 'page')
  }
  if (matches.length === 0) {
    add(HOME_PAGE_FILE, 'Contenido principal del preview', 'page')
  }

  return matches
}

export function ensureProjectFiles(
  studio: StudioState,
  buildName: string,
  blocks: StudioBlock[],
): StudioState['files'] {
  if (studio.files.some((f) => f.path === THEME_FILE)) return studio.files
  return scaffoldProjectFiles(buildName, studio.template, blocks, studio.theme, studio.modules)
}
