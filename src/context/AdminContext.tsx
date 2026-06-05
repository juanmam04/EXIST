import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { User } from '../types/user'
import { getAdminDataSnapshot, type AdminDataSnapshot, type AdminDbProfile } from '../lib/adminData'
import { fetchAdminProfiles } from '../services/adminApi'

interface AdminContextValue {
  adminUser: User
  data: AdminDataSnapshot
  refresh: () => void
  searchQuery: string
  setSearchQuery: (q: string) => void
}

const AdminContext = createContext<AdminContextValue | null>(null)

export function AdminProvider({
  adminUser,
  children,
}: {
  adminUser: User
  children: ReactNode
}) {
  const [tick, setTick] = useState(0)
  const [searchQuery, setSearchQuery] = useState('')
  const [dbProfiles, setDbProfiles] = useState<AdminDbProfile[]>([])

  const refresh = useCallback(() => setTick((t) => t + 1), [])

  useEffect(() => {
    let cancelled = false
    fetchAdminProfiles()
      .then((profiles) => {
        if (!cancelled) setDbProfiles(profiles)
      })
      .catch(() => {
        if (!cancelled) setDbProfiles([])
      })
    return () => {
      cancelled = true
    }
  }, [tick])

  const data = useMemo(() => {
    void tick
    return getAdminDataSnapshot(dbProfiles)
  }, [tick, dbProfiles])

  const value = useMemo(
    () => ({ adminUser, data, refresh, searchQuery, setSearchQuery }),
    [adminUser, data, refresh, searchQuery],
  )

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>
}

export function useAdmin() {
  const ctx = useContext(AdminContext)
  if (!ctx) throw new Error('useAdmin must be used within AdminProvider')
  return ctx
}
