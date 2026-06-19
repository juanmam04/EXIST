import type { Build } from '../types/build'
import type { StudioState } from '../types/studio'

function pickNewer(a: Build, b: Build): Build {
  return new Date(a.updatedAt).getTime() >= new Date(b.updatedAt).getTime() ? a : b
}

/** Keep local GitHub connection when remote sync would drop it. */
function mergeBuildPair(local: Build, remote: Build): Build {
  const base = pickNewer(local, remote)
  const localGh = local.workspace.studio?.githubConnection
  if (!localGh?.connected || localGh.isMock) return base

  const baseGh = base.workspace.studio?.githubConnection
  if (baseGh?.connected && !baseGh.isMock) return base

  const localStudio = local.workspace.studio
  const baseStudio = base.workspace.studio
  if (!localStudio || !baseStudio) return base

  const studio: StudioState = {
    ...baseStudio,
    githubConnection: localGh,
    gitSync:
      localStudio.gitSync.status !== 'no_github_connected'
        ? localStudio.gitSync
        : baseStudio.gitSync,
    repoConnection: localStudio.repoConnection ?? baseStudio.repoConnection,
    buildMode: localStudio.buildMode !== 'unset' ? localStudio.buildMode : baseStudio.buildMode,
  }

  return {
    ...base,
    workspace: {
      ...base.workspace,
      studio,
    },
  }
}

/** Merge remote DB builds with local cache — never drop local-only builds. */
export function mergeRemoteBuilds(
  localAll: Build[],
  remote: Build[],
  userId: string,
): { merged: Build[]; unsyncedIds: string[] } {
  const others = localAll.filter((b) => b.userId !== userId)
  const localForUser = localAll.filter((b) => b.userId === userId)

  const mergedForUser: Build[] = []
  const unsyncedIds: string[] = []
  const handled = new Set<string>()

  for (const remoteBuild of remote) {
    const local = localForUser.find((b) => b.id === remoteBuild.id)
    mergedForUser.push(local ? mergeBuildPair(local, remoteBuild) : remoteBuild)
    handled.add(remoteBuild.id)
  }

  for (const localBuild of localForUser) {
    if (handled.has(localBuild.id)) continue
    mergedForUser.push(localBuild)
    unsyncedIds.push(localBuild.id)
  }

  mergedForUser.sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  )

  return {
    merged: [...mergedForUser, ...others],
    unsyncedIds,
  }
}

/** Reattach builds stored under orphaned user ids for the same email. */
export function reattachOrphanedBuilds(allBuilds: Build[], userId: string, email: string): Build[] {
  const registry = loadEmailUserRegistry()
  const canonicalId = registry[email.trim().toLowerCase()] ?? userId

  const orphanIds = new Set(
    Object.entries(registry)
      .filter(([registeredEmail, id]) => registeredEmail === email.trim().toLowerCase() && id !== userId)
      .map(([, id]) => id),
  )

  // Also collect stale ids from registry pointing to same email
  if (canonicalId !== userId) {
    orphanIds.add(canonicalId)
  }

  if (orphanIds.size === 0) return allBuilds

  let changed = false
  const next = allBuilds.map((b) => {
    if (!orphanIds.has(b.userId)) return b
    changed = true
    return { ...b, userId, updatedAt: new Date().toISOString() }
  })

  if (changed) {
    registerUserEmail(email, userId)
  }

  return next
}

/**
 * If the current user has no builds but localStorage has builds under another
 * single user id, adopt them (common after sign-out/sign-in before stable ids).
 */
export function adoptOrphanBuilds(allBuilds: Build[], userId: string): Build[] {
  const mine = allBuilds.filter((b) => b.userId === userId)
  if (mine.length > 0) return allBuilds

  const orphanIds = [...new Set(allBuilds.map((b) => b.userId).filter((id) => id !== userId))]
  if (orphanIds.length !== 1) return allBuilds

  const orphanId = orphanIds[0]
  return allBuilds.map((b) =>
    b.userId === orphanId ? { ...b, userId, updatedAt: new Date().toISOString() } : b,
  )
}

const EMAIL_USER_IDS_KEY = 'exist_user_ids'

export function loadEmailUserRegistry(): Record<string, string> {
  try {
    const raw = localStorage.getItem(EMAIL_USER_IDS_KEY)
    return raw ? (JSON.parse(raw) as Record<string, string>) : {}
  } catch {
    return {}
  }
}

export function saveEmailUserRegistry(registry: Record<string, string>) {
  localStorage.setItem(EMAIL_USER_IDS_KEY, JSON.stringify(registry))
}

export function getStableUserId(email: string): string {
  const normalized = email.trim().toLowerCase()
  const registry = loadEmailUserRegistry()
  if (registry[normalized]) return registry[normalized]
  const id = crypto.randomUUID()
  registry[normalized] = id
  saveEmailUserRegistry(registry)
  return id
}

export function registerUserEmail(email: string, userId: string) {
  const normalized = email.trim().toLowerCase()
  const registry = loadEmailUserRegistry()
  registry[normalized] = userId
  saveEmailUserRegistry(registry)
}
