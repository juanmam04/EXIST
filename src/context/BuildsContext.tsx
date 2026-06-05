import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { Build, Decision, FeedbackItem } from '../types/build'
import type { ExecutionSystem } from '../types/executionSystem'
import { loadBuilds, saveBuilds } from '../lib/storage'
import { createBuildFromSystem } from '../lib/createBuildFromSystem'
import { canCreateBuild, canAddSession } from '../lib/planLimits'
import { transformFeedback } from '../lib/mockFeedback'
import {
  adoptOrphanBuilds,
  mergeRemoteBuilds,
  reattachOrphanedBuilds,
} from '../lib/mergeBuilds'
import {
  checkApiDb,
  createBuildApi,
  fetchBuilds,
  syncUser,
  updateBuildApi,
} from '../services/buildsApi'
import { useAuth } from './AuthContext'

interface BuildsContextValue {
  builds: Build[]
  buildCount: number
  saveBuild: (system: ExecutionSystem) => Build | null
  getBuild: (id: string) => Build | undefined
  updateBuild: (id: string, updater: (build: Build) => Build) => void
  addDecision: (buildId: string, text: string) => void
  addFeedback: (buildId: string, raw: string) => void
  canCreateNewBuild: boolean
  canAddSessionToBuild: (buildId: string) => boolean
  upgradeModalOpen: boolean
  openUpgradeModal: () => void
  closeUpgradeModal: () => void
  dbEnabled: boolean
}

const BuildsContext = createContext<BuildsContextValue | null>(null)

export function BuildsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [allBuilds, setAllBuilds] = useState<Build[]>(() => loadBuilds())
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false)
  const [dbEnabled, setDbEnabled] = useState(false)
  const dbEnabledRef = useRef(false)

  useEffect(() => {
    checkApiDb().then((enabled) => {
      setDbEnabled(enabled)
      dbEnabledRef.current = enabled
    })
  }, [])

  const pushBuildToServer = useCallback(
    async (build: Build, mode: 'create' | 'update') => {
      if (!dbEnabledRef.current || !user) return
      try {
        await syncUser(user)
        if (mode === 'create') await createBuildApi(user.id, build)
        else await updateBuildApi(user.id, build)
      } catch (error) {
        console.warn('[EXIST] Failed to sync build to database:', error)
      }
    },
    [user],
  )

  useEffect(() => {
    if (!user) {
      setAllBuilds(loadBuilds())
      return
    }

    setAllBuilds((prev) => {
      const loaded = prev.length ? prev : loadBuilds()
      const adopted = adoptOrphanBuilds(loaded, user.id)
      const reattached = reattachOrphanedBuilds(adopted, user.id, user.email)
      saveBuilds(reattached)
      return reattached
    })

    if (!dbEnabled) return

    let cancelled = false

    fetchBuilds(user.id)
      .then((remote) => {
        if (cancelled) return
        setAllBuilds((prev) => {
          const { merged, unsyncedIds } = mergeRemoteBuilds(prev, remote, user.id)
          saveBuilds(merged)

          for (const buildId of unsyncedIds) {
            const build = merged.find((b) => b.id === buildId)
            if (build) void pushBuildToServer(build, 'create')
          }

          return merged
        })
      })
      .catch(() => {
        if (!cancelled) setAllBuilds(loadBuilds())
      })

    return () => {
      cancelled = true
    }
  }, [user?.id, user?.email, dbEnabled, pushBuildToServer])

  const builds = useMemo(
    () => (user ? allBuilds.filter((b) => b.userId === user.id) : []),
    [allBuilds, user],
  )

  const persistLocal = useCallback((next: Build[]) => {
    setAllBuilds(next)
    saveBuilds(next)
  }, [])

  const syncBuild = useCallback(
    async (build: Build, mode: 'create' | 'update') => {
      await pushBuildToServer(build, mode)
    },
    [pushBuildToServer],
  )

  const updateBuild = useCallback(
    (id: string, updater: (build: Build) => Build) => {
      let updated: Build | undefined
      const next = allBuilds.map((b) => {
        if (b.id !== id) return b
        updated = { ...updater(b), updatedAt: new Date().toISOString() }
        return updated
      })
      persistLocal(next)
      if (updated) void syncBuild(updated, 'update')
    },
    [allBuilds, persistLocal, syncBuild],
  )

  const saveBuild = useCallback(
    (system: ExecutionSystem): Build | null => {
      if (!user) throw new Error('Must be logged in to save builds')
      const userBuilds = allBuilds.filter((b) => b.userId === user.id)
      if (!canCreateBuild(userBuilds)) {
        setUpgradeModalOpen(true)
        return null
      }
      const build = createBuildFromSystem(system, user.id)
      persistLocal([build, ...allBuilds])
      void syncBuild(build, 'create')
      return build
    },
    [user, allBuilds, persistLocal, syncBuild],
  )

  const getBuild = useCallback((id: string) => builds.find((b) => b.id === id), [builds])

  const addDecision = useCallback(
    (buildId: string, text: string) => {
      if (!text.trim()) return
      const decision: Decision = {
        id: crypto.randomUUID(),
        text: text.trim(),
        createdAt: new Date().toISOString(),
      }
      updateBuild(buildId, (b) => ({
        ...b,
        workspace: {
          ...b.workspace,
          decisions: [decision, ...b.workspace.decisions],
          recentDecision: text.trim(),
        },
      }))
    },
    [updateBuild],
  )

  const addFeedback = useCallback(
    (buildId: string, raw: string) => {
      if (!raw.trim()) return
      const transformed = transformFeedback(raw)
      const item: FeedbackItem = {
        id: crypto.randomUUID(),
        raw: raw.trim(),
        createdAt: new Date().toISOString(),
        ...transformed,
      }
      updateBuild(buildId, (b) => ({
        ...b,
        workspace: { ...b.workspace, feedback: [item, ...b.workspace.feedback] },
      }))
    },
    [updateBuild],
  )

  const canCreateNewBuild = useMemo(() => canCreateBuild(builds), [builds])

  const canAddSessionToBuild = useCallback(
    (buildId: string) => {
      const build = builds.find((b) => b.id === buildId)
      if (!build) return false
      return canAddSession(build)
    },
    [builds],
  )

  const value = useMemo(
    () => ({
      builds,
      buildCount: builds.length,
      saveBuild,
      getBuild,
      updateBuild,
      addDecision,
      addFeedback,
      canCreateNewBuild,
      canAddSessionToBuild,
      upgradeModalOpen,
      openUpgradeModal: () => setUpgradeModalOpen(true),
      closeUpgradeModal: () => setUpgradeModalOpen(false),
      dbEnabled,
    }),
    [
      builds,
      saveBuild,
      getBuild,
      updateBuild,
      addDecision,
      addFeedback,
      canCreateNewBuild,
      canAddSessionToBuild,
      upgradeModalOpen,
      dbEnabled,
    ],
  )

  return <BuildsContext.Provider value={value}>{children}</BuildsContext.Provider>
}

export function useBuilds() {
  const context = useContext(BuildsContext)
  if (!context) throw new Error('useBuilds must be used within BuildsProvider')
  return context
}

export const useProjects = useBuilds
