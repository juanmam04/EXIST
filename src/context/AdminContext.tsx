import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { User } from '../types/user'
import { getAdminDataSnapshot, type AdminDataSnapshot } from '../lib/adminData'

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

  const refresh = useCallback(() => setTick((t) => t + 1), [])

  const data = useMemo(() => {
    void tick
    return getAdminDataSnapshot()
  }, [tick])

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
