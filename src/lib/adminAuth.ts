import type { Profile } from '../types/profile'
import type { User } from '../types/user'

export type AppRole = 'admin' | 'user'

export function getUserRole(user: User | null | undefined, profile?: Profile | null): AppRole {
  if (profile?.role === 'admin') return 'admin'
  if (user?.role === 'admin') return 'admin'
  return 'user'
}

export function isAdminUser(user: User | null | undefined, profile?: Profile | null): boolean {
  return getUserRole(user, profile) === 'admin'
}
