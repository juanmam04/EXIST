import { supabase } from '../lib/supabase'
import type { Profile } from '../types/profile'
import type { User } from '../types/user'

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle()

  if (error) {
    console.warn('[EXIST] Failed to fetch profile:', error.message)
    return null
  }
  return data as Profile | null
}

export function profileToUser(profile: Profile): User {
  return {
    id: profile.id,
    name: profile.full_name?.trim() || profile.email?.split('@')[0] || 'User',
    email: profile.email ?? '',
    createdAt: profile.created_at,
    role: profile.role === 'admin' ? 'admin' : 'user',
    avatarUrl: profile.avatar_url ?? undefined,
    plan: profile.plan,
  }
}

export async function refreshProfile(userId: string): Promise<Profile | null> {
  return fetchProfile(userId)
}
