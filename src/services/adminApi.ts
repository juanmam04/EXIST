import { apiUrl } from '../lib/api'
import { setUserRoleOverride } from '../lib/adminStorage'
import { supabase } from '../lib/supabase'

async function authHeaders(): Promise<HeadersInit> {
  const {
    data: { session },
  } = await supabase.auth.getSession()
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (session?.access_token) {
    headers.Authorization = `Bearer ${session.access_token}`
  }
  return headers
}

export async function promoteMeAdmin(secret?: string): Promise<{ ok: true; role: string }> {
  const res = await fetch(apiUrl('/api/admin/promote-me'), {
    method: 'POST',
    headers: await authHeaders(),
    body: JSON.stringify({ secret: secret?.trim() || undefined }),
  })
  const data = (await res.json()) as { error?: string; role?: string }
  if (!res.ok) throw new Error(data.error ?? 'Could not activate admin access')
  const {
    data: { session },
  } = await supabase.auth.getSession()
  if (session?.user.id) setUserRoleOverride(session.user.id, 'admin')
  return { ok: true, role: data.role ?? 'admin' }
}

export async function fetchAdminProfiles(): Promise<
  Array<{
    id: string
    email: string | null
    role: string
    plan: string
    full_name: string | null
    created_at?: string
    updated_at?: string
  }>
> {
  const res = await fetch(apiUrl('/api/admin/users'), {
    headers: await authHeaders(),
  })
  const data = (await res.json()) as {
    error?: string
    profiles?: Array<{
      id: string
      email: string | null
      role: string
      plan: string
      full_name: string | null
      created_at?: string
      updated_at?: string
    }>
  }
  if (!res.ok) throw new Error(data.error ?? 'Could not load users')
  return data.profiles ?? []
}

export function profilesToRoleMap(
  profiles: Array<{ id: string; role: string }>,
): Record<string, 'admin' | 'user'> {
  const map: Record<string, 'admin' | 'user'> = {}
  for (const p of profiles) {
    map[p.id] = p.role === 'admin' ? 'admin' : 'user'
  }
  return map
}
export async function setUserRoleApi(
  userId: string,
  role: 'admin' | 'user',
): Promise<{ ok: true; role: string }> {
  const res = await fetch(apiUrl('/api/admin/set-user-role'), {
    method: 'POST',
    headers: await authHeaders(),
    body: JSON.stringify({ userId, role }),
  })
  const data = (await res.json()) as { error?: string; role?: string }
  if (!res.ok) throw new Error(data.error ?? 'Could not update role')
  setUserRoleOverride(userId, role)
  return { ok: true, role: data.role ?? role }
}
