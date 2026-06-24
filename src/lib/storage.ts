import type { User } from '../types/user'
import type { Build } from '../types/build'
import type { ExecutionBlueprint } from '../types/executionBlueprint'
import type { ExecutionSystem } from '../types/executionSystem'
import { createBuildFromSystem } from './createBuildFromSystem'

const KEYS = {
  user: 'exist_user',
  builds: 'exist_builds',
  projects: 'exist_projects',
  preview: 'exist_preview',
} as const

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

function write(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value))
}

export function loadUser(): User | null {
  return read<User>(KEYS.user)
}

export function saveUser(user: User) {
  write(KEYS.user, user)
}

export function clearUser() {
  localStorage.removeItem(KEYS.user)
}

interface LegacyProject {
  id: string
  userId: string
  projectName: string
  originalIdea: string
  createdAt: string
  executionSystem: ExecutionSystem
}

function migrateLegacyProjects(legacy: LegacyProject[]): Build[] {
  return legacy.map((p) => {
    const build = createBuildFromSystem(p.executionSystem, p.userId, p.id)
    return { ...build, createdAt: p.createdAt, name: p.projectName }
  })
}

function normalizeBuilds(raw: Build[]): Build[] {
  let changed = false

  const normalized = raw
    .filter((b) => b?.id && b?.userId && b?.executionSystem)
    .map((b) => {
      if (b.workspace?.sessions?.length) return b

      changed = true
      const repaired = createBuildFromSystem(b.executionSystem, b.userId, b.id)
      return {
        ...repaired,
        name: b.name || repaired.name,
        originalIdea: b.originalIdea || repaired.originalIdea,
        createdAt: b.createdAt || repaired.createdAt,
        updatedAt: b.updatedAt || repaired.updatedAt,
      }
    })

  if (changed) saveBuilds(normalized)
  return normalized
}

export function loadBuilds(): Build[] {
  const builds = read<Build[]>(KEYS.builds)
  if (builds?.length) return normalizeBuilds(builds)

  const legacy = read<LegacyProject[]>(KEYS.projects)
  if (legacy?.length) {
    const migrated = migrateLegacyProjects(legacy)
    saveBuilds(migrated)
    return migrated
  }

  return []
}

export function saveBuilds(builds: Build[]) {
  write(KEYS.builds, builds)
}

export function loadPreview(): ExecutionBlueprint | ExecutionSystem | null {
  try {
    const raw = sessionStorage.getItem(KEYS.preview)
    return raw ? (JSON.parse(raw) as ExecutionBlueprint | ExecutionSystem) : null
  } catch {
    return null
  }
}

export function savePreview(data: ExecutionBlueprint | ExecutionSystem) {
  sessionStorage.setItem(KEYS.preview, JSON.stringify(data))
}

export function clearPreview() {
  sessionStorage.removeItem(KEYS.preview)
}
