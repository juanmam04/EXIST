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
import type { BuildConfig } from '../types/buildConfig'
import type { ExecutionBlueprint } from '../types/executionBlueprint'
import type { ExecutionSystem } from '../types/executionSystem'
import { loadBuilds, saveBuilds } from '../lib/storage'
import { createBuildFromBlueprint, createBuildFromSystem } from '../lib/createBuildFromSystem'
import { normalizeBuild, normalizeBuilds } from '../lib/normalizeBuild'
import { canCreateBuild, canAddSession, getUserPlan } from '../lib/planLimits'
import { isAdminUser } from '../lib/adminAuth'
import { transformFeedback } from '../lib/mockFeedback'
import { mergeRemoteBuilds } from '../lib/mergeBuilds'
import { logActivity } from '../lib/adminStorage'
import { isSupabaseConfigured } from '../lib/supabase'
import {
  createSupabaseBuild,
  fetchSupabaseBuilds,
  updateSupabaseBuild,
} from '../services/supabaseBuilds'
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
  saveBuild: (
    blueprint: ExecutionBlueprint | ExecutionSystem,
    options?: { ideaId?: string; buildConfig?: BuildConfig },
  ) => Build | null
  registerBuild: (build: Build) => Build | null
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
  buildsLoading: boolean
}

const BuildsContext = createContext<BuildsContextValue | null>(null)

export function BuildsProvider({ children }: { children: ReactNode }) {
  const { user, profile } = useAuth()
  const [allBuilds, setAllBuilds] = useState<Build[]>(() => normalizeBuilds(loadBuilds()))
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false)
  const [dbEnabled, setDbEnabled] = useState(false)
  const [buildsLoading, setBuildsLoading] = useState(false)
  const dbEnabledRef = useRef(false)
  const supabaseEnabled = isSupabaseConfigured()

  const isAdmin = isAdminUser(user, profile)
  const planOptions = useMemo(() => ({ isAdmin }), [isAdmin])
  const userPlan = getUserPlan(profile?.plan ?? user?.plan, planOptions)

  useEffect(() => {
    if (supabaseEnabled) {
      setDbEnabled(true)
      dbEnabledRef.current = true
      void checkApiDb().then((apiDb) => {
        dbEnabledRef.current = apiDb
      })
      return
    }
    checkApiDb().then((enabled) => {
      setDbEnabled(enabled)
      dbEnabledRef.current = enabled
    })
  }, [supabaseEnabled])

  const pushBuildToExpress = useCallback(
    async (build: Build, mode: 'create' | 'update') => {
      if (supabaseEnabled || !dbEnabledRef.current || !user) return
      try {
        await syncUser(user)
        if (mode === 'create') await createBuildApi(user.id, build)
        else await updateBuildApi(user.id, build)
      } catch (error) {
        console.warn('[EXIST] Failed to sync build to API:', error)
      }
    },
    [user, supabaseEnabled],
  )

  const pushBuildToSupabase = useCallback(
    async (build: Build, mode: 'create' | 'update') => {
      if (!supabaseEnabled) return
      if (mode === 'create') await createSupabaseBuild(build)
      else await updateSupabaseBuild(build)
      if (dbEnabledRef.current && user) {
        await syncUser(user)
        if (mode === 'create') await createBuildApi(user.id, build)
        else await updateBuildApi(user.id, build)
      }
    },
    [supabaseEnabled, user],
  )

  useEffect(() => {
    if (!user) {
      setAllBuilds(loadBuilds())
      return
    }

    let cancelled = false
    setBuildsLoading(true)

    const loadRemote = async () => {
      try {
        if (supabaseEnabled) {
          const remote = await fetchSupabaseBuilds(user.id)
          if (cancelled) return
          setAllBuilds((prev) => {
            const localForUser = (prev.length ? prev : loadBuilds()).filter(
              (b) => b.userId === user.id,
            )
            const { merged, unsyncedIds } = mergeRemoteBuilds(localForUser, remote, user.id)
            saveBuilds(merged)

            for (const buildId of unsyncedIds) {
              const build = merged.find((b) => b.id === buildId)
              if (build) {
                void pushBuildToSupabase(build, 'create').catch((err) => {
                  console.warn('[EXIST] Failed to sync build:', err)
                })
              }
            }

            return merged
          })
          return
        }

        if (dbEnabledRef.current) {
          const remote = await fetchBuilds(user.id)
          if (cancelled) return
          setAllBuilds((prev) => {
            const localForUser = (prev.length ? prev : loadBuilds()).filter(
              (b) => b.userId === user.id,
            )
            const { merged, unsyncedIds } = mergeRemoteBuilds(localForUser, remote, user.id)
            saveBuilds(merged)
            for (const buildId of unsyncedIds) {
              const build = merged.find((b) => b.id === buildId)
              if (build) void pushBuildToExpress(build, 'create')
            }
            return merged
          })
        }
      } catch {
        if (!cancelled) {
          setAllBuilds(loadBuilds().filter((b) => b.userId === user.id))
        }
      } finally {
        if (!cancelled) setBuildsLoading(false)
      }
    }

    void loadRemote()

    return () => {
      cancelled = true
    }
  }, [user?.id, supabaseEnabled, pushBuildToSupabase, pushBuildToExpress])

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
      if (supabaseEnabled) {
        await pushBuildToSupabase(build, mode)
        return
      }
      await pushBuildToExpress(build, mode)
    },
    [supabaseEnabled, pushBuildToSupabase, pushBuildToExpress],
  )

  const updateBuild = useCallback(
    (id: string, updater: (build: Build) => Build) => {
      setAllBuilds((prev) => {
        let updated: Build | undefined
        const next = prev.map((b) => {
          if (b.id !== id) return b
          updated = normalizeBuild({ ...updater(b), updatedAt: new Date().toISOString() })
          return updated
        })
        saveBuilds(next)
        if (updated) {
          void syncBuild(updated, 'update').catch((err) => {
            console.warn('[EXIST] Failed to sync build update:', err)
          })
        }
        return next
      })
    },
    [syncBuild],
  )

  const saveBuild = useCallback(
    (
      blueprintOrSystem: ExecutionBlueprint | ExecutionSystem,
      options?: { ideaId?: string; buildConfig?: BuildConfig },
    ): Build | null => {
      if (!user) throw new Error('Must be logged in to save builds')
      const userBuilds = allBuilds.filter((b) => b.userId === user.id)
      if (!canCreateBuild(userBuilds, userPlan, planOptions)) {
        setUpgradeModalOpen(true)
        return null
      }
      const build =
        'product_promise' in blueprintOrSystem
          ? createBuildFromBlueprint(blueprintOrSystem, user.id, crypto.randomUUID(), options)
          : createBuildFromSystem(blueprintOrSystem, user.id, crypto.randomUUID(), options)
      persistLocal([build, ...allBuilds])
      logActivity({
        type: 'build_created',
        label: `Created build "${build.name}"`,
        userEmail: user.email,
        buildName: build.name,
      })
      void syncBuild(build, 'create').catch((err) => {
        console.warn('[EXIST] Failed to sync new build:', err)
      })
      return build
    },
    [user, allBuilds, persistLocal, syncBuild, userPlan, planOptions],
  )

  const registerBuild = useCallback(
    (build: Build): Build | null => {
      if (!user) throw new Error('Must be logged in to save builds')
      const userBuilds = allBuilds.filter((b) => b.userId === user.id)
      if (!canCreateBuild(userBuilds, userPlan, planOptions)) {
        setUpgradeModalOpen(true)
        return null
      }
      const normalized = normalizeBuild({ ...build, userId: user.id, updatedAt: new Date().toISOString() })
      persistLocal([normalized, ...allBuilds])
      logActivity({
        type: 'build_created',
        label: `Created build "${normalized.name}" from repository`,
        userEmail: user.email,
        buildName: normalized.name,
      })
      void syncBuild(normalized, 'create').catch((err) => {
        console.warn('[EXIST] Failed to sync new build:', err)
      })
      return normalized
    },
    [user, allBuilds, persistLocal, syncBuild, userPlan, planOptions],
  )

  const getBuild = useCallback(
    (id: string) => {
      const found = builds.find((b) => b.id === id)
      return found ? normalizeBuild(found) : undefined
    },
    [builds],
  )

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

  const canCreateNewBuild = useMemo(
    () => canCreateBuild(builds, userPlan, planOptions),
    [builds, userPlan, planOptions],
  )

  const canAddSessionToBuild = useCallback(
    (buildId: string) => {
      const build = builds.find((b) => b.id === buildId)
      if (!build) return false
      return canAddSession(build, userPlan, planOptions)
    },
    [builds, userPlan, planOptions],
  )

  const value = useMemo(
    () => ({
      builds,
      buildCount: builds.length,
      saveBuild,
      registerBuild,
      getBuild,
      updateBuild,
      addDecision,
      addFeedback,
      canCreateNewBuild,
      canAddSessionToBuild,
      upgradeModalOpen,
      openUpgradeModal: () => {
        if (isAdmin) return
        setUpgradeModalOpen(true)
      },
      closeUpgradeModal: () => setUpgradeModalOpen(false),
      dbEnabled: supabaseEnabled || dbEnabled,
      buildsLoading,
    }),
    [
      builds,
      saveBuild,
      registerBuild,
      getBuild,
      updateBuild,
      addDecision,
      addFeedback,
      canCreateNewBuild,
      canAddSessionToBuild,
      upgradeModalOpen,
      supabaseEnabled,
      dbEnabled,
      buildsLoading,
      isAdmin,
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
