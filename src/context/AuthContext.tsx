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
import { clearUser, loadUser, saveUser } from '../lib/storage'
import { getStableUserId, registerUserEmail } from '../lib/mergeBuilds'
import { syncUser, checkApiDb } from '../services/buildsApi'

type AuthMode = 'signin' | 'signup'

interface AuthContextValue {
  user: User | null
  isAuthenticated: boolean
  signIn: (email: string, name?: string) => void
  signUp: (email: string, name: string) => void
  signOut: () => void
  authModalOpen: boolean
  authModalMode: AuthMode
  openAuth: (mode?: AuthMode) => void
  closeAuth: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

function persistUser(user: User, syncRemote = true) {
  saveUser(user)
  if (syncRemote) {
    checkApiDb().then((enabled) => {
      if (enabled) void syncUser(user).catch(() => {})
    })
  }
}

function createUser(email: string, name: string): User {
  const normalized = email.trim().toLowerCase()
  const id = getStableUserId(normalized)
  const user: User = {
    id,
    name: name.trim() || normalized.split('@')[0],
    email: normalized,
    createdAt: new Date().toISOString(),
  }
  registerUserEmail(normalized, id)
  return user
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => loadUser())
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [authModalMode, setAuthModalMode] = useState<AuthMode>('signin')

  useEffect(() => {
    if (user) registerUserEmail(user.email, user.id)
  }, [user])

  const signIn = useCallback((email: string, name?: string) => {
    const normalized = email.trim().toLowerCase()
    const existing = loadUser()
    const next =
      existing?.email === normalized
        ? existing
        : createUser(email, name ?? email.split('@')[0])
    registerUserEmail(next.email, next.id)
    persistUser(next)
    setUser(next)
    setAuthModalOpen(false)
  }, [])

  const signUp = useCallback((email: string, name: string) => {
    const next = createUser(email, name)
    persistUser(next)
    setUser(next)
    setAuthModalOpen(false)
  }, [])

  const signOut = useCallback(() => {
    clearUser()
    setUser(null)
  }, [])

  const openAuth = useCallback((mode: AuthMode = 'signin') => {
    setAuthModalMode(mode)
    setAuthModalOpen(true)
  }, [])

  const closeAuth = useCallback(() => {
    setAuthModalOpen(false)
  }, [])

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      signIn,
      signUp,
      signOut,
      authModalOpen,
      authModalMode,
      openAuth,
      closeAuth,
    }),
    [user, signIn, signUp, signOut, authModalOpen, authModalMode, openAuth, closeAuth],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
