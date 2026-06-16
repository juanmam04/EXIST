import type { Session } from '@supabase/supabase-js'
import type { Profile } from '../types/profile'
import type { User } from '../types/user'

export function sessionToFallbackUser(session: Session): User {
  const meta = session.user.user_metadata ?? {}
  const email = session.user.email ?? ''
  return {
    id: session.user.id,
    name: (meta.full_name as string) || (meta.name as string) || email.split('@')[0] || 'User',
    email,
    createdAt: session.user.created_at,
    role: 'user',
    avatarUrl: (meta.avatar_url as string) || undefined,
    plan: 'free',
  }
}

export function resolveUser(profile: Profile | null, session: Session | null): User | null {
  if (!session) return null
  if (profile) {
    return {
      id: profile.id,
      name: profile.full_name?.trim() || profile.email?.split('@')[0] || 'User',
      email: profile.email ?? session.user.email ?? '',
      createdAt: profile.created_at,
      role: profile.role === 'admin' ? 'admin' : 'user',
      avatarUrl: profile.avatar_url ?? undefined,
      plan: profile.plan,
    }
  }
  return sessionToFallbackUser(session)
}

export function authErrorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'message' in error) {
    const msg = String((error as { message: string }).message)
    if (msg.includes('Invalid login credentials')) return 'Invalid email or password.'
    if (msg.includes('Email not confirmed')) return 'Check your email to confirm your account.'
    if (msg.includes('User already registered')) return 'An account with this email already exists.'
    if (msg.includes('provider is not enabled')) {
      return 'Google no está activado en Supabase. Ve a Authentication → Providers → Google, actívalo y pega el Client ID y Secret. También puedes correr: npm run setup:google-oauth'
    }
    return msg
  }
  return 'Something went wrong. Please try again.'
}
