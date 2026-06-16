import type { StudioBlock, StudioState, StudioTemplate, StudioTheme } from '../types/studio'
import { DEFAULT_STUDIO_THEME } from '../types/studio'

export const THEME_FILE = 'src/theme.json'
export const HOME_PAGE_FILE = 'src/pages/home.json'
export const STUDIO_CONFIG_FILE = 'studio.config.json'

export interface HomePageFile {
  blocks: StudioBlock[]
}

export interface StudioConfigFile {
  template: StudioTemplate
  modules: string[]
  buildName: string
}

export function serializeTheme(theme: StudioTheme): string {
  return JSON.stringify(theme, null, 2)
}

export function serializeHome(blocks: StudioBlock[]): string {
  return JSON.stringify({ blocks }, null, 2)
}

export function serializeConfig(config: StudioConfigFile): string {
  return JSON.stringify(config, null, 2)
}

export function parseThemeFile(content: string): StudioTheme {
  try {
    return { ...DEFAULT_STUDIO_THEME, ...JSON.parse(content) }
  } catch {
    return { ...DEFAULT_STUDIO_THEME }
  }
}

export function parseHomeFile(content: string): StudioBlock[] {
  try {
    const parsed = JSON.parse(content) as HomePageFile
    return Array.isArray(parsed.blocks) ? parsed.blocks : []
  } catch {
    return []
  }
}

export function scaffoldProjectFiles(
  buildName: string,
  template: StudioTemplate,
  blocks: StudioBlock[],
  theme: StudioTheme = DEFAULT_STUDIO_THEME,
  modules: string[] = [],
): StudioState['files'] {
  const now = new Date().toISOString()
  return [
    { path: THEME_FILE, content: serializeTheme(theme), updatedAt: now },
    { path: HOME_PAGE_FILE, content: serializeHome(blocks), updatedAt: now },
    {
      path: STUDIO_CONFIG_FILE,
      content: serializeConfig({ template, modules, buildName }),
      updatedAt: now,
    },
  ]
}

export function readThemeFromFiles(files: StudioState['files']): StudioTheme {
  const file = files.find((f) => f.path === THEME_FILE)
  return file ? parseThemeFile(file.content) : { ...DEFAULT_STUDIO_THEME }
}

export function readBlocksFromFiles(files: StudioState['files']): StudioBlock[] {
  const file = files.find((f) => f.path === HOME_PAGE_FILE)
  return file ? parseHomeFile(file.content) : []
}

export function readFileContent(files: StudioState['files'], path: string): string | null {
  return files.find((f) => f.path === path)?.content ?? null
}

export function writeFileContent(
  files: StudioState['files'],
  path: string,
  content: string,
): StudioState['files'] {
  const now = new Date().toISOString()
  const idx = files.findIndex((f) => f.path === path)
  const entry = { path, content, updatedAt: now }
  if (idx >= 0) {
    const next = [...files]
    next[idx] = entry
    return next
  }
  return [...files, entry]
}

export function syncPreviewFromFiles(
  studio: StudioState,
  blocksFallback: StudioBlock[],
): Pick<StudioState, 'theme' | 'files'> & { blocks: StudioBlock[] } {
  const files = studio.files.length
    ? studio.files
    : scaffoldProjectFiles('', studio.template, blocksFallback, studio.theme, studio.modules)

  const theme = readThemeFromFiles(files)
  const blocks = readBlocksFromFiles(files)
  return {
    theme,
    blocks: blocks.length ? blocks : blocksFallback,
    files,
  }
}
