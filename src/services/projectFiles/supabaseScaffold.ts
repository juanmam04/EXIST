export function supabaseClientTs(): string {
  return `import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL ?? ''
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY ?? ''

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
`
}

export function authContextTsx(locale: 'es' | 'en'): string {
  const signIn = locale === 'es' ? 'Ingresar' : 'Sign in'
  const signOut = locale === 'es' ? 'Salir' : 'Sign out'
  return `import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabaseClient'

interface AuthContextValue {
  session: Session | null
  user: User | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<{ error: string | null }>
  signUp: (email: string, password: string) => Promise<{ error: string | null }>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return { error: error?.message ?? null }
  }

  const signUp = async (email: string, password: string) => {
    const { error } = await supabase.auth.signUp({ email, password })
    return { error: error?.message ?? null }
  }

  const signOut = async () => {
    await supabase.auth.signOut()
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        loading,
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

export const authLabels = { signIn: '${signIn}', signOut: '${signOut}' }
`
}

export function studioMigrationSql(tableName: string): string {
  const safe = tableName.replace(/[^a-z0-9_]/gi, '_').toLowerCase() || 'items'
  return `-- Run in Supabase SQL Editor
create table if not exists public.${safe} (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  created_at timestamptz not null default now()
);

alter table public.${safe} enable row level security;

create policy "Users read own ${safe}"
  on public.${safe} for select using (auth.uid() = user_id);

create policy "Users insert own ${safe}"
  on public.${safe} for insert with check (auth.uid() = user_id);

create policy "Users update own ${safe}"
  on public.${safe} for update using (auth.uid() = user_id);

create policy "Users delete own ${safe}"
  on public.${safe} for delete using (auth.uid() = user_id);
`
}

export function databaseHelperTs(tableName: string): string {
  const safe = tableName.replace(/[^a-z0-9_]/gi, '_').toLowerCase() || 'items'
  const Type = safe.charAt(0).toUpperCase() + safe.slice(1)
  return `import { supabase } from './supabaseClient'

export interface ${Type}Row {
  id: string
  user_id: string
  title: string
  created_at: string
}

export async function list${Type}(): Promise<${Type}Row[]> {
  const { data, error } = await supabase.from('${safe}').select('*').order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function create${Type}(title: string): Promise<${Type}Row> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')
  const { data, error } = await supabase
    .from('${safe}')
    .insert({ title, user_id: user.id })
    .select()
    .single()
  if (error) throw error
  return data
}
`
}
