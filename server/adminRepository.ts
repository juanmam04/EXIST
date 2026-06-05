import { getPool } from './db.js'

export interface ProfileRow {
  id: string
  email: string | null
  full_name: string | null
  role: string
  plan: string
  created_at?: string
  updated_at?: string
}

export async function countAdmins(): Promise<number> {
  const pool = getPool()
  if (!pool) return 0
  const { rows } = await pool.query<{ count: string }>(
    `select count(*)::text as count from public.profiles where role = 'admin'`,
  )
  return Number(rows[0]?.count ?? 0)
}

export async function getProfileById(userId: string): Promise<ProfileRow | null> {
  const pool = getPool()
  if (!pool) return null
  const { rows } = await pool.query<ProfileRow>(
    `select id, email, full_name, role, plan from public.profiles where id = $1`,
    [userId],
  )
  return rows[0] ?? null
}

export async function ensureProfile(
  userId: string,
  email: string,
  fullName?: string | null,
): Promise<ProfileRow> {
  const pool = getPool()
  if (!pool) throw new Error('Database not configured')

  const { rows } = await pool.query<ProfileRow>(
    `insert into public.profiles (id, email, full_name, role)
     values ($1, $2, $3, 'user')
     on conflict (id) do update set email = excluded.email, updated_at = now()
     returning id, email, full_name, role, plan`,
    [userId, email, fullName ?? null],
  )
  return rows[0]
}

export async function setProfileRole(
  userId: string,
  role: 'admin' | 'user',
): Promise<ProfileRow> {
  const pool = getPool()
  if (!pool) throw new Error('Database not configured')

  const { rows } = await pool.query<ProfileRow>(
    `update public.profiles
     set role = $2, updated_at = now()
     where id = $1
     returning id, email, full_name, role, plan`,
    [userId, role],
  )

  if (!rows[0]) throw new Error('Profile not found')
  return rows[0]
}

export async function listAllProfiles(): Promise<ProfileRow[]> {
  const pool = getPool()
  if (!pool) return []
  const { rows } = await pool.query<ProfileRow>(
    `select id, email, full_name, role, plan, created_at, updated_at
     from public.profiles
     order by created_at desc`,
  )
  return rows
}

export async function promoteProfileToAdmin(
  userId: string,
  email: string,
  fullName?: string | null,
): Promise<ProfileRow> {
  await ensureProfile(userId, email, fullName)
  return setProfileRole(userId, 'admin')
}
