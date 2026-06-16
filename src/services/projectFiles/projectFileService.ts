import type { ProjectFile, ProjectFileSnapshot } from '../../types/projectFiles'

const STORAGE_PREFIX = 'exist_project_files_'

interface ProjectFileStore {
  buildId: string
  files: Record<string, ProjectFile>
  snapshots: ProjectFileSnapshot[]
}

function storageKey(buildId: string): string {
  return `${STORAGE_PREFIX}${buildId}`
}

function uid(): string {
  return crypto.randomUUID()
}

function now(): string {
  return new Date().toISOString()
}

function languageForPath(path: string): string {
  if (path.endsWith('.tsx')) return 'tsx'
  if (path.endsWith('.ts')) return 'typescript'
  if (path.endsWith('.css')) return 'css'
  if (path.endsWith('.html')) return 'html'
  if (path.endsWith('.json')) return 'json'
  return 'text'
}

function loadStore(buildId: string): ProjectFileStore {
  try {
    const raw = localStorage.getItem(storageKey(buildId))
    if (raw) return JSON.parse(raw) as ProjectFileStore
  } catch {
    /* empty */
  }
  return { buildId, files: {}, snapshots: [] }
}

function saveStore(store: ProjectFileStore): void {
  localStorage.setItem(storageKey(store.buildId), JSON.stringify(store))
}

export function listFiles(buildId: string): ProjectFile[] {
  const store = loadStore(buildId)
  return Object.values(store.files).sort((a, b) => a.path.localeCompare(b.path))
}

export function readFile(buildId: string, path: string): ProjectFile | null {
  return loadStore(buildId).files[path] ?? null
}

export function fileExists(buildId: string, path: string): boolean {
  return Boolean(loadStore(buildId).files[path])
}

export function writeFile(
  buildId: string,
  path: string,
  content: string,
  generatedBy: ProjectFile['generatedBy'] = 'exist',
  versionId?: string,
): ProjectFile {
  const store = loadStore(buildId)
  const existing = store.files[path]
  const file: ProjectFile = {
    path,
    content,
    language: languageForPath(path),
    createdAt: existing?.createdAt ?? now(),
    updatedAt: now(),
    generatedBy,
    versionId,
  }
  store.files[path] = file
  saveStore(store)
  return file
}

export function updateFile(
  buildId: string,
  path: string,
  updater: (content: string) => string,
  generatedBy: ProjectFile['generatedBy'] = 'exist',
  versionId?: string,
): ProjectFile | null {
  const existing = readFile(buildId, path)
  if (!existing) return null
  return writeFile(buildId, path, updater(existing.content), generatedBy, versionId)
}

export function createFile(
  buildId: string,
  path: string,
  content: string,
  generatedBy: ProjectFile['generatedBy'] = 'exist',
  versionId?: string,
): ProjectFile {
  if (fileExists(buildId, path)) {
    return writeFile(buildId, path, content, generatedBy, versionId)
  }
  return writeFile(buildId, path, content, generatedBy, versionId)
}

export function deleteFile(buildId: string, path: string): boolean {
  const store = loadStore(buildId)
  if (!store.files[path]) return false
  delete store.files[path]
  saveStore(store)
  return true
}

export function searchFiles(buildId: string, query: string): ProjectFile[] {
  const q = query.toLowerCase()
  return listFiles(buildId).filter(
    (f) => f.path.toLowerCase().includes(q) || f.content.toLowerCase().includes(q),
  )
}

export function snapshotFiles(
  buildId: string,
  reason: string,
  command: string,
  versionId?: string,
): ProjectFileSnapshot {
  const store = loadStore(buildId)
  const snapshot: ProjectFileSnapshot = {
    id: uid(),
    buildId,
    files: listFiles(buildId).map((f) => ({ ...f })),
    createdAt: now(),
    reason,
    command,
    versionId,
  }
  store.snapshots = [snapshot, ...store.snapshots].slice(0, 50)
  saveStore(store)
  return snapshot
}

export function restoreFileSnapshot(buildId: string, snapshot: ProjectFileSnapshot): void {
  const store = loadStore(buildId)
  store.files = {}
  for (const file of snapshot.files) {
    store.files[file.path] = { ...file, updatedAt: now() }
  }
  saveStore(store)
}

export function getSnapshot(buildId: string, snapshotId: string): ProjectFileSnapshot | null {
  return loadStore(buildId).snapshots.find((s) => s.id === snapshotId) ?? null
}

export function getSnapshotByVersionId(buildId: string, versionId: string): ProjectFileSnapshot | null {
  return loadStore(buildId).snapshots.find((s) => s.versionId === versionId) ?? null
}

export function clearProjectFiles(buildId: string): void {
  localStorage.removeItem(storageKey(buildId))
}

export function bulkWriteFiles(
  buildId: string,
  files: { path: string; content: string }[],
  generatedBy: ProjectFile['generatedBy'] = 'exist',
  versionId?: string,
): ProjectFile[] {
  return files.map((f) => writeFile(buildId, f.path, f.content, generatedBy, versionId))
}

export { loadStore as _loadStoreForTests }
