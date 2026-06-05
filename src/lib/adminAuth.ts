import type { User } from '../types/user'
import type { Profile } from '../types/profile'

export function isAdminUser(user: User | null | undefined, profile?: Profile | null): boolean {
  if (profile?.role === 'admin') return true
  if (user?.role === 'admin') return true
  return false
}
