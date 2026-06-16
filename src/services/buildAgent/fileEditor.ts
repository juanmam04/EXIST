import type { FileDiff, VirtualProjectFile } from '../../types/buildAgent'

export function computeLineDiff(before: string, after: string): FileDiff['lines'] {
  const beforeLines = before.split('\n')
  const afterLines = after.split('\n')
  const lines: FileDiff['lines'] = []
  const max = Math.max(beforeLines.length, afterLines.length)

  for (let i = 0; i < max; i++) {
    const b = beforeLines[i]
    const a = afterLines[i]
    if (b === a) continue
    if (b !== undefined && a !== undefined) {
      lines.push({ type: 'remove', content: b, line: i + 1 })
      lines.push({ type: 'add', content: a, line: i + 1 })
    } else if (b !== undefined) {
      lines.push({ type: 'remove', content: b, line: i + 1 })
    } else if (a !== undefined) {
      lines.push({ type: 'add', content: a, line: i + 1 })
    }
  }
  return lines
}

export function applyFileEdit(
  files: VirtualProjectFile[],
  path: string,
  newContent: string,
): { files: VirtualProjectFile[]; diff: FileDiff } {
  const now = new Date().toISOString()
  const existing = files.find((f) => f.path === path)
  const before = existing?.content ?? ''
  const diff: FileDiff = {
    path,
    before,
    after: newContent,
    lines: computeLineDiff(before, newContent),
  }

  const entry: VirtualProjectFile = { path, content: newContent, updatedAt: now }
  const idx = files.findIndex((f) => f.path === path)
  const next = [...files]
  if (idx >= 0) next[idx] = entry
  else next.push(entry)

  return { files: next, diff }
}

export function patchJsonFile<T extends object>(
  files: VirtualProjectFile[],
  path: string,
  patch: Partial<T>,
): { files: VirtualProjectFile[]; diff: FileDiff } {
  const existing = files.find((f) => f.path === path)
  let base: T
  try {
    base = existing ? (JSON.parse(existing.content) as T) : ({} as T)
  } catch {
    base = {} as T
  }
  const merged = { ...base, ...patch }
  return applyFileEdit(files, path, JSON.stringify(merged, null, 2))
}
